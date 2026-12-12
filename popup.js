import { BLS_DATA } from "./src/bls_data.js";
import { STATE_RULES, unavailableState } from "./src/states_data.js";
import { runScorpSimulation } from "./src/tax_engine.js";

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "scorpreport_ext_state_v1";

const DEFAULTS = {
  netProfit: 180000,
  stateCode: "TX",
  filingStatus: "single",
  soc: "15-1252",
  percentile: "p50"
};

let lastSim = null;
let copyTimer = null;

function fmtUsd(n) {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? "-$" : "$") + Math.abs(v).toLocaleString("en-US");
}

function fmtSigned(n) {
  const v = Math.round(Number(n) || 0);
  if (v > 0) return "+$" + v.toLocaleString("en-US") + "/yr";
  if (v < 0) return "-$" + Math.abs(v).toLocaleString("en-US") + "/yr";
  return "$0/yr";
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveState(st) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch {}
}

export function buildCpaBriefMarkdown(sim, socTitle) {
  const missing = unavailableState(sim.inputs.stateCode) || unavailableState(sim.inputs.stateName);
  if (missing) return [missing.title, missing.note, missing.next].join("\n\n");
  const sp = sim.comparison.soleProp;
  const sc = sim.comparison.sCorp;
  const lines = [
    `# 2026 S-Corp vs. LLC Estimate (${sim.inputs.stateName})`,
    "",
    `- **Verdict:** ${sim.verdictTitle}`,
    `- **Net Profit:** ${fmtUsd(sim.inputs.netProfit)} · **Filing:** ${sim.inputs.filingStatus.toUpperCase()}`,
    `- **Role / BLS Basis:** ${socTitle} (May 2025 BLS OEWS) · **W-2 Salary:** ${fmtUsd(sim.salaryUsed)}`,
    `- **Pass-Through Distribution:** ${fmtUsd(sc.passThroughDistribution)}`,
    "",
    "## Side-by-Side Comparison (2026 OBBBA + IRS Rev. Proc. 2025-32)",
    `- SE / Payroll Tax: ${fmtUsd(sp.seOrPayrollTax)} (LLC) vs. ${fmtUsd(sc.seOrPayrollTax)} (S-Corp)`,
    `- Federal Income Tax: ${fmtUsd(sp.fedIncomeTax)} (LLC) vs. ${fmtUsd(sc.fedIncomeTax)} (S-Corp)`,
    `- §199A QBI Deduction: ${fmtUsd(sp.qbiDeduction)} (LLC) vs. ${fmtUsd(sc.qbiDeduction)} (S-Corp)`,
    `- State Entity Tax: ${fmtUsd(sp.stateEntityTax)} (LLC) vs. ${fmtUsd(sc.stateEntityTax)} (S-Corp)`,
    `- Est. Compliance / Payroll Overhead: $0 (LLC) vs. ${fmtUsd(sc.complianceCost)} (S-Corp)`,
    `- **Total Burden:** ${fmtUsd(sp.totalTaxAndCost)} (LLC) vs. ${fmtUsd(sc.totalTaxAndCost)} (S-Corp)`,
    `- **Net Annual S-Corp Savings:** ${fmtSigned(sim.netAnnualSavings)}`
  ];
  if (sim.traps?.length) {
    lines.push("", "## Notes & Edge Cases");
    for (const t of sim.traps) lines.push(`- ${t.title}`);
  }
  lines.push("", "_Generated 100% offline with ScorpReport 2026 (https://scorpreport.com) — confirm with your CPA._");
  return lines.join("\n");
}

function populateDropdowns() {
  const stateSel = $("in-state");
  const states = Object.entries(STATE_RULES).sort((a, b) => a[1].name.localeCompare(b[1].name));
  for (const [code, info] of states) {
    const opt = document.createElement("option");
    opt.value = code;
    opt.disabled = info.available === false;
    opt.textContent = info.option || `${info.name} (${code})`;
    stateSel.append(opt);
  }

  const socSel = $("in-soc");
  const socs = Object.entries(BLS_DATA.socs).sort((a, b) => a[1].title.localeCompare(b[1].title));
  for (const [code, info] of socs) {
    const opt = document.createElement("option");
    opt.value = code;
    opt.textContent = info.title;
    socSel.append(opt);
  }
}

function readInputs() {
  return {
    netProfit: Math.max(20000, Math.min(2500000, Number($("in-profit").value) || DEFAULTS.netProfit)),
    stateCode: $("in-state").value || DEFAULTS.stateCode,
    filingStatus: $("in-filing").value || DEFAULTS.filingStatus,
    soc: $("in-soc").value || DEFAULTS.soc,
    percentile: $("in-pct").value || DEFAULTS.percentile
  };
}

function syncPresets(profit) {
  document.querySelectorAll(".preset").forEach((btn) => {
    btn.classList.toggle("is-on", Number(btn.dataset.profit) === Number(profit));
  });
}

function render() {
  const st = readInputs();
  saveState(st);
  syncPresets(st.netProfit);

  const sim = runScorpSimulation({
    netProfit: st.netProfit,
    stateCode: st.stateCode,
    filingStatus: st.filingStatus,
    percentile: st.percentile,
    hats: [{ soc: st.soc, pct: 100 }]
  });
  $("btn-copy").disabled = sim.status === "unavailable";
  $("btn-web").style.display = sim.status === "unavailable" ? "none" : "";
  $("tab-sens").disabled = sim.status === "unavailable";
  if (sim.status === "unavailable") {
    lastSim = null;
    selectTab("break");
    delete $("hero-card").dataset.verdict;
    $("out-badge").textContent = "Not available";
    for (const id of ["out-savings", "out-salary", "out-dist"]) $(id).textContent = "—";
    $("tbody-break").textContent = "";
    $("tbody-sens").textContent = "";
    $("traps").textContent = sim.reason;
    return;
  }
  lastSim = sim;

  const badgeLabels = {
    ELECT_SCORP: "Elect S-Corp",
    BORDERLINE: "Borderline",
    STAY_LLC: "Stay LLC"
  };

  $("hero-card").dataset.verdict = sim.verdict;
  $("out-savings").textContent = fmtSigned(sim.netAnnualSavings);
  $("out-badge").textContent = badgeLabels[sim.verdict] || sim.verdict;
  $("out-salary").textContent = fmtUsd(sim.salaryUsed);
  $("out-dist").textContent = fmtUsd(sim.comparison.sCorp.passThroughDistribution);

  const sp = sim.comparison.soleProp;
  const sc = sim.comparison.sCorp;
  const rows = [
    ["SE / Payroll Tax", fmtUsd(sp.seOrPayrollTax), fmtUsd(sc.seOrPayrollTax), false],
    ["Federal Income Tax", fmtUsd(sp.fedIncomeTax), fmtUsd(sc.fedIncomeTax), false],
    ["§199A QBI Deduction", fmtUsd(sp.qbiDeduction), fmtUsd(sc.qbiDeduction), false],
    ["State Personal Tax", fmtUsd(sp.statePersonalTax), fmtUsd(sc.statePersonalTax), false],
    ["State Entity Tax", fmtUsd(sp.stateEntityTax), fmtUsd(sc.stateEntityTax), false],
    ["Payroll / 1120-S Admin", fmtUsd(sp.complianceCost), fmtUsd(sc.complianceCost), false],
    ["Total Tax & Cost", fmtUsd(sp.totalTaxAndCost), fmtUsd(sc.totalTaxAndCost), true]
  ];

  const tb = $("tbody-break");
  tb.textContent = "";
  for (const [label, v1, v2, isTot] of rows) {
    const tr = document.createElement("tr");
    if (isTot) tr.className = "tot";
    const td0 = document.createElement("td"); td0.textContent = label;
    const td1 = document.createElement("td"); td1.className = "r"; td1.textContent = v1;
    const td2 = document.createElement("td"); td2.className = "r"; td2.textContent = v2;
    tr.append(td0, td1, td2);
    tb.append(tr);
  }

  const trapsEl = $("traps");
  trapsEl.textContent = "";
  for (const t of (sim.traps || []).slice(0, 3)) {
    const div = document.createElement("div");
    div.className = `trap ${t.severity || "info"}`;
    const h = document.createElement("strong");
    h.textContent = t.title;
    const p = document.createElement("span");
    p.textContent = t.detail;
    div.append(h, p);
    trapsEl.append(div);
  }

  // Sensitivity table across P25 / P50 / P75
  const stb = $("tbody-sens");
  stb.textContent = "";
  for (const [key, label] of [["p25", "P25 (Lower Market)"], ["p50", "P50 (Median Market)"], ["p75", "P75 (Experienced)"]]) {
    const s = runScorpSimulation({
      netProfit: st.netProfit,
      stateCode: st.stateCode,
      filingStatus: st.filingStatus,
      percentile: key,
      hats: [{ soc: st.soc, pct: 100 }]
    });
    const tr = document.createElement("tr");
    if (key === st.percentile) tr.className = "tot";
    const td0 = document.createElement("td"); td0.textContent = label;
    const td1 = document.createElement("td"); td1.className = "r"; td1.textContent = fmtUsd(s.salaryUsed);
    const td2 = document.createElement("td");
    td2.className = "r " + (s.netAnnualSavings >= 0 ? "pos" : "neg");
    td2.textContent = fmtSigned(s.netAnnualSavings);
    tr.append(td0, td1, td2);
    stb.append(tr);
  }
}

function selectTab(which) {
  const isBreak = which === "break";
  $("tab-break").setAttribute("aria-selected", String(isBreak));
  $("tab-sens").setAttribute("aria-selected", String(!isBreak));
  $("panel-break").hidden = !isBreak;
  $("panel-sens").hidden = isBreak;
}

function applyStateToInputs(st) {
  $("in-profit").value = String(st.netProfit);
  const code = unavailableState(st.stateCode)?.code || st.stateCode;
  $("in-state").value = STATE_RULES[code] ? code : DEFAULTS.stateCode;
  $("in-filing").value = st.filingStatus;
  $("in-soc").value = BLS_DATA.socs[st.soc] ? st.soc : DEFAULTS.soc;
  $("in-pct").value = st.percentile;
}

function init() {
  if (typeof document === "undefined") return;
  populateDropdowns();
  const params = new URLSearchParams(window.location.search);
  const st = loadState();
  if (params.get("profit")) st.netProfit = Number(params.get("profit")) || st.netProfit;
  const stateParam = params.get("state") || params.get("stateCode");
  const code = unavailableState(stateParam)?.code || stateParam?.toUpperCase();
  if (code && STATE_RULES[code]) st.stateCode = code;
  if (params.get("filing")) st.filingStatus = params.get("filing");
  if (params.get("soc") && BLS_DATA.socs[params.get("soc")]) st.soc = params.get("soc");
  if (params.get("pct") && ["p25", "p50", "p75"].includes(params.get("pct"))) st.percentile = params.get("pct");
  applyStateToInputs(st);

  for (const id of ["in-profit", "in-state", "in-filing", "in-soc", "in-pct"]) {
    $(id).addEventListener("input", render);
    $(id).addEventListener("change", render);
  }
  document.querySelectorAll(".preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("in-profit").value = btn.dataset.profit;
      render();
    });
  });
  $("btn-reset").addEventListener("click", () => {
    applyStateToInputs(DEFAULTS);
    render();
  });
  $("tab-break").addEventListener("click", () => selectTab("break"));
  $("tab-sens").addEventListener("click", () => selectTab("sens"));
  $("btn-copy").addEventListener("click", async () => {
    if (!lastSim) return;
    const socTitle = BLS_DATA.socs[$("in-soc").value]?.title || "Selected Role";
    const md = buildCpaBriefMarkdown(lastSim, socTitle);
    try { await navigator.clipboard.writeText(md); } catch {}
    const btn = $("btn-copy");
    btn.classList.add("is-ok");
    btn.textContent = "Copied Brief ✓";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      btn.classList.remove("is-ok");
      btn.textContent = "Copy CPA Brief (.md)";
    }, 1800);
  });

  render();
  if (lastSim && params.get("tab") === "sens") selectTab("sens");
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", init);
}
