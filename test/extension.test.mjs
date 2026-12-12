import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runScorpSimulation } from "../src/tax_engine.js";
import { BLS_DATA } from "../src/bls_data.js";
import { STATE_RULES } from "../src/states_data.js";
import { buildCpaBriefMarkdown } from "../popup.js";

const ROOT = resolve(import.meta.dirname, "..");

test("Manifest strictly obeys Chrome Web Store caps and requests ZERO permissions", () => {
  const m = JSON.parse(readFileSync(join(ROOT, "manifest.json"), "utf8"));
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.equal(m.version, pkg.version);
  assert.equal(m.manifest_version, 3);
  assert.ok(m.name.length <= 75, `name too long: ${m.name.length}`);
  assert.ok(m.short_name.length <= 12, `short_name too long: ${m.short_name.length}`);
  assert.ok(m.description.length <= 132, `description too long: ${m.description.length}`);
  assert.deepEqual(m.permissions, []);
  assert.equal(m.host_permissions, undefined);
});

test("Engine enables 51 US jurisdictions and produces clean 2026 TX & CA estimates", () => {
  assert.equal(Object.values(STATE_RULES).filter((st) => st.available !== false).length, 51);
  assert.ok(Object.keys(BLS_DATA.socs).length >= 15);
  const tx = runScorpSimulation({ netProfit: 180000, stateCode: "TX", filingStatus: "single", percentile: "p50", hats: [{ soc: "15-1252", pct: 100 }] });
  assert.equal(tx.taxYear, 2026);
  assert.ok(Number.isFinite(tx.netAnnualSavings));
  assert.ok(tx.salaryUsed >= 15000);

  const ca = runScorpSimulation({ netProfit: 180000, stateCode: "CA", filingStatus: "single", percentile: "p50", hats: [{ soc: "15-1252", pct: 100 }] });
  assert.ok(ca.comparison.sCorp.stateEntityTax >= 800, "CA minimum franchise / 1.5% entity tax missing");
  assert.ok(ca.netAnnualSavings < tx.netAnnualSavings, "CA S-Corp surtax should reduce net savings vs TX");
});

test("NH unavailable and stale estimates never produce a CPA brief", () => {
  for (const netProfit of [109000, 109001]) {
    const sim = runScorpSimulation({ netProfit, stateCode: "NH" });
    assert.equal(sim.status, "unavailable");
    assert.equal(sim.verdict, null);
    assert.equal(sim.netAnnualSavings, null);
    const stale = runScorpSimulation({ netProfit, stateCode: "CA" });
    stale.inputs.stateCode = "NH";
    for (const result of [sim, stale]) {
      const md = buildCpaBriefMarkdown(result, "Example");
      assert.match(md, /No estimate for New Hampshire/);
      assert.doesNotMatch(md, /Verdict|Total Burden|Savings|\$/);
    }
  }
});

test("saved NH scenarios and deep links clear results, exports and sensitivity until a supported state is selected", async () => {
  const initial = readFileSync(join(ROOT, "popup.html"), "utf8");
  assert.doesNotMatch(initial, /ELECT_SCORP|Elect S-Corp|\+\$0\/yr/);
  const node = () => ({
    dataset: {}, children: [], events: {}, style: {},
    addEventListener(type, cb) { this.events[type] = cb; },
    setAttribute() {},
    append(...items) { this.children.push(...items); },
    set textContent(value) { this.text = value; this.children = []; },
    get textContent() { return this.text; }
  });
  const elements = new Map();
  const el = (id) => {
    if (!elements.has(id)) elements.set(id, node());
    return elements.get(id);
  };
  let init;
  globalThis.document = {
    createElement: node, getElementById: el, querySelectorAll: () => [],
    addEventListener(type, cb) { if (type === "DOMContentLoaded") init = cb; }
  };
  globalThis.window = {
    location: { search: "?tab=sens" },
    localStorage: { getItem: () => JSON.stringify({ stateCode: "NH", netProfit: 109001 }), setItem() {} }
  };
  const assertUnavailable = () => {
    assert.equal(el("in-state").value, "NH");
    assert.equal(el("hero-card").dataset.verdict, undefined);
    assert.equal(el("out-badge").textContent, "Not available");
    for (const id of ["out-savings", "out-salary", "out-dist"]) assert.equal(el(id).textContent, "—");
    for (const id of ["tbody-sens", "tbody-break"]) assert.equal(el(id).children.length, 0);
    assert.equal(el("btn-copy").disabled, true);
    assert.equal(el("btn-web").style.display, "none");
    assert.equal(el("panel-sens").hidden, true);
    assert.match(el("traps").textContent, /gross receipts/);
  };
  try {
    await import("../popup.js?test-dom");
    init();
    assertUnavailable();
    assert.equal(el("in-state").children.find((opt) => opt.value === "NH").disabled, true);
    el("in-state").value = "TX";
    el("in-state").events.change();
    assert.equal(el("btn-copy").disabled, false);
    assert.equal(el("btn-web").style.display, "");
    assert.equal(el("tbody-sens").children.length, 3);
    assert.match(el("out-savings").textContent, /\$/);
    el("in-state").value = "NH";
    el("in-state").events.change();
    assertUnavailable();
    elements.clear();
    window.localStorage.getItem = () => null;
    window.location.search = "?state=new-hampshire&profit=109000&tab=sens";
    init();
    assertUnavailable();
  } finally {
    delete globalThis.document;
    delete globalThis.window;
  }
});

test("CPA Brief Markdown formats cleanly with zero NaN or undefined", () => {
  const sim = runScorpSimulation({ netProfit: 220000, stateCode: "NY", filingStatus: "mfj", percentile: "p50", hats: [{ soc: "13-1111", pct: 100 }] });
  const md = buildCpaBriefMarkdown(sim, BLS_DATA.socs["13-1111"].title);
  assert.doesNotMatch(md, /NaN|undefined/);
  assert.match(md, /2026 S-Corp vs\. LLC Estimate/);
  assert.match(md, /Total Burden:/);
});

test("Privacy guarantee: zero network calls anywhere in extension JS", () => {
  const forbidden = /\b(?:fetch\s*\(|XMLHttpRequest|WebSocket|navigator\.sendBeacon)\b/;
  for (const f of ["popup.js", "src/tax_engine.js", "src/bls_data.js", "src/states_data.js"]) {
    const code = readFileSync(join(ROOT, f), "utf8");
    assert.doesNotMatch(code, forbidden, `Unexpected network API in ${f}`);
  }
});
