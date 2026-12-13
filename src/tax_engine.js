// Legacy federal helpers and wage lookups remain for compatibility.
// State comparisons and elections are unavailable pending review.
import { BLS_DATA } from "./bls_data.js";
import { PAUSE, unavailableState } from "./states_data.js";

export const TAX_2026 = {
  ssWageBase: 184500,
  oasdiRate: 0.124,
  medicareRate: 0.029,
  addlMedicareRate: 0.009,
  seBaseFactor: 0.9235,
  futaMax: 42,
  defaultSuta: 250,
  solo401kEmployeeMax: 24500,
  solo401kTotalMax: 72000,
  stdDeduction: {
    single: 16100,
    mfj: 32200,
    hoh: 24150,
    mfs: 16100
  },
  addlMedThreshold: {
    single: 200000,
    mfj: 250000,
    hoh: 200000,
    mfs: 125000
  },
  qbiThreshold: {
    single: 201775,
    mfj: 403500,
    hoh: 201775,
    mfs: 201775
  },
  qbiPhaseIn: {
    single: 75000,
    mfj: 150000,
    hoh: 75000,
    mfs: 75000
  },
  brackets: {
    single: [
      [12400, 0.10],
      [50400, 0.12],
      [105700, 0.22],
      [201775, 0.24],
      [256225, 0.32],
      [640600, 0.35],
      [Infinity, 0.37]
    ],
    mfj: [
      [24800, 0.10],
      [100800, 0.12],
      [211400, 0.22],
      [403550, 0.24],
      [512450, 0.32],
      [768700, 0.35],
      [Infinity, 0.37]
    ],
    hoh: [
      [17700, 0.10],
      [67450, 0.12],
      [105700, 0.22],
      [201750, 0.24],
      [256200, 0.32],
      [640600, 0.35],
      [Infinity, 0.37]
    ],
    mfs: [
      [12400, 0.10],
      [50400, 0.12],
      [105700, 0.22],
      [201775, 0.24],
      [256225, 0.32],
      [384350, 0.35],
      [Infinity, 0.37]
    ]
  }
};

export function calcFederalIncomeTax(taxableIncome, filingStatus) {
  const brackets = TAX_2026.brackets[filingStatus] || TAX_2026.brackets.single;
  const inc = Math.max(0, taxableIncome);
  let tax = 0;
  let prev = 0;
  for (const [cap, rate] of brackets) {
    if (inc <= prev) break;
    const chunk = Math.min(inc, cap) - prev;
    tax += chunk * rate;
    prev = cap;
  }
  return tax;
}

// Compute 2026 OBBBA IRC § 199A QBI deduction
export function calcQbiDeduction({ qbi, taxableBeforeQbi, w2Wages, filingStatus, isSstb }) {
  if (qbi <= 0 || taxableBeforeQbi <= 0) return 0;
  const thresh = TAX_2026.qbiThreshold[filingStatus] ?? TAX_2026.qbiThreshold.single;
  const phaseRange = TAX_2026.qbiPhaseIn[filingStatus] ?? TAX_2026.qbiPhaseIn.single;
  const raw20 = 0.20 * qbi;
  const capTaxable = 0.20 * taxableBeforeQbi;

  let deduction = 0;
  if (taxableBeforeQbi <= thresh) {
    deduction = raw20;
  } else {
    const ratio = Math.min(1, (taxableBeforeQbi - thresh) / phaseRange);
    if (isSstb) {
      if (ratio >= 1) {
        deduction = 0;
      } else {
        const keep = 1 - ratio;
        const reducedQbi20 = raw20 * keep;
        const wageLimit = 0.50 * w2Wages * keep;
        const excess = Math.max(0, reducedQbi20 - wageLimit);
        deduction = reducedQbi20 - excess * ratio;
      }
    } else {
      const wageLimit = 0.50 * w2Wages;
      const excess = Math.max(0, raw20 - wageLimit);
      deduction = raw20 - excess * ratio;
    }
  }

  // OBBBA 2026 active minimum QBI deduction ($400 when active QBI >= $1,000)
  if (qbi >= 1000 && deduction < 400) {
    deduction = 400;
  }
  return Math.min(Math.max(0, deduction), capTaxable);
}

// Lookup BLS OEWS May 2025 wages for SOC + MSA (with transparent fallback to National)
export function lookupBlsWages(socCode, msaId) {
  const nat = BLS_DATA.socs[socCode] || BLS_DATA.socs["13-1111"];
  let wages = nat.w;
  let areaLabel = "U.S. National (May 2025 BLS OEWS)";
  let usedMsa = false;

  if (msaId && msaId !== "NAT") {
    const msa = BLS_DATA.msas.find((m) => m.id === msaId);
    if (msa && msa.wages && msa.wages[nat.soc] && msa.wages[nat.soc][2]) {
      wages = msa.wages[nat.soc];
      areaLabel = `${msa.name} (MSA ${msa.id}, May 2025 BLS OEWS)`;
      usedMsa = true;
    }
  }

  // Fill any missing percentile slots from national safely
  const filled = [0, 1, 2, 3, 4, 5].map((i) => wages[i] ?? nat.w[i] ?? wages[2] ?? nat.w[2] ?? 75000);
  return {
    soc: nat.soc,
    title: nat.title,
    blsTitle: nat.bls_title,
    areaLabel,
    usedMsa,
    p10: filled[0],
    p25: filled[1],
    p50: filled[2],
    p75: filled[3],
    p90: filled[4],
    mean: filled[5]
  };
}

// Weighted "Many Hats" Reasonable Compensation calculation (IRS Cost Approach)
export function computeManyHatsSalary({ hats, msaId, percentile = "p50" }) {
  const validHats = (hats || [])
    .filter((h) => h && h.soc && Number(h.pct) > 0)
    .map((h) => ({ soc: h.soc, pct: Number(h.pct) }));
  if (validHats.length === 0) {
    validHats.push({ soc: "13-1111", pct: 70 }, { soc: "41-4011", pct: 15 }, { soc: "43-6011", pct: 15 });
  }
  const totalPct = validHats.reduce((a, h) => a + h.pct, 0) || 100;
  const pctKey = ["p10", "p25", "p50", "p75", "p90"].includes(percentile) ? percentile : "p50";

  let weighted = 0;
  let weightedP25 = 0;
  let weightedP50 = 0;
  let weightedP75 = 0;
  const breakdown = validHats.map((h) => {
    const share = h.pct / totalPct;
    const w = lookupBlsWages(h.soc, msaId);
    const roleVal = w[pctKey];
    weighted += roleVal * share;
    weightedP25 += w.p25 * share;
    weightedP50 += w.p50 * share;
    weightedP75 += w.p75 * share;
    return {
      soc: w.soc,
      title: w.title,
      sharePct: Math.round(share * 1000) / 10,
      areaLabel: w.areaLabel,
      usedMsa: w.usedMsa,
      p25: w.p25,
      p50: w.p50,
      p75: w.p75,
      selectedAnnual: roleVal,
      weightedContribution: Math.round(roleVal * share)
    };
  });

  return {
    percentile: pctKey,
    recommendedSalary: Math.round(weighted / 500) * 500,
    bandLow: Math.round(weightedP25 / 500) * 500,
    bandMid: Math.round(weightedP50 / 500) * 500,
    bandHigh: Math.round(weightedP75 / 500) * 500,
    breakdown
  };
}

// Preserve the unavailable response shape. A missing comparison must not
// become zero tax or an implicit default to another jurisdiction.
export function calcStateEntityTaxDelta(stateCode) {
  const state = unavailableState(stateCode);
  return {
    status: "unavailable", reason: state?.note ?? PAUSE, state,
    scorpEntityTax: null, solePropEntityTax: null, netExtraEntityTax: null
  };
}

export function runScorpSimulation(input) {
  const a = unavailableState(input?.stateCode);
  const b = unavailableState(input?.state);
  const state = a && b && a !== b ? null : a ?? b;
  return {
    status: "unavailable", reason: state?.note ?? PAUSE,
    inputs: { stateCode: state?.code ?? null, stateName: state?.name ?? null },
    comparison: { soleProp: { stateEntityTax: null }, sCorp: { stateEntityTax: null } },
    netAnnualSavings: null, verdict: null
  };
}
