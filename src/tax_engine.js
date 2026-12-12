// Deterministic 2026 Federal (OBBBA P.L. 119-21 / Rev. Proc. 2025-32) + State/Local + BLS OEWS S-Corp Engine
// Pure calculation & public federal BLS wage-benchmarking software. Zero LLM hallucinations.

import { BLS_DATA } from "./bls_data.js";
import { STATE_RULES, unavailableState } from "./states_data.js";

// Verified 2026 Federal Tax Constants (IRS Rev. Proc. 2025-32 & OBBBA P.L. 119-21)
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

// Compute state/city S-Corp entity-level surtax delta vs Sole Prop
export function calcStateEntityTaxDelta(stateCode, scorpPassThroughProfit, solePropProfit, officerSalary = 0) {
  const missing = unavailableState(stateCode);
  if (missing) {
    return { status: "unavailable", reason: missing.note, state: missing,
      scorpEntityTax: null, solePropEntityTax: null, netExtraEntityTax: null };
  }
  const st = STATE_RULES[stateCode] || STATE_RULES.TX;
  let scorpEntityTax = 0;
  let solePropEntityTax = 0;

  if (stateCode === "CA") {
    scorpEntityTax = Math.max(800, Math.round(Math.max(0, scorpPassThroughProfit) * 0.015));
    solePropEntityTax = 0;
  } else if (stateCode === "NYC") {
    // NYC General Corporation Tax (GCT) applies to S-Corps at the GREATER of:
    // (1) 8.85% of Entire Net Income, (2) Alternative Income-Plus-Compensation base (8.85% * 30% * [ENI + Officer Comp - $40,000]), or Fixed Min ($25+)
    const gctNetBase = Math.max(0, scorpPassThroughProfit) * 0.0885;
    const gctAltCompBase = Math.max(0, scorpPassThroughProfit + officerSalary - 40000) * 0.30 * 0.0885;
    scorpEntityTax = Math.max(25, Math.round(Math.max(gctNetBase, gctAltCompBase)));
    // Sole Prop NYC Unincorporated Business Tax (UBT): 4% with $5k allowance + statutory credit phasing out $100k -> $150k taxable
    const ubtTaxable = Math.max(0, solePropProfit - 5000);
    if (ubtTaxable <= 100000) {
      solePropEntityTax = 0;
    } else if (ubtTaxable < 150000) {
      const rawUbt = ubtTaxable * 0.04;
      const creditRatio = (150000 - ubtTaxable) / 50000;
      solePropEntityTax = Math.round(rawUbt * (1 - creditRatio));
    } else {
      solePropEntityTax = Math.round(ubtTaxable * 0.04);
    }
  } else if (stateCode === "DC") {
    scorpEntityTax = Math.max(250, Math.round(Math.max(0, scorpPassThroughProfit) * 0.0825));
    // DC also has Unincorporated Business Franchise Tax (UBT) above $12k gross for non-personal-service, though personal service professionals (80%+ services) are exempt from UBT!
    solePropEntityTax = 0;
  } else if (stateCode === "TN") {
    // TN Excise 6.5% after $50k standard excise deduction (applies to LLC & S-Corp; W-2 salary reduces S-Corp net earnings!)
    scorpEntityTax = Math.max(100, Math.round(Math.max(0, scorpPassThroughProfit - 50000) * 0.065));
    solePropEntityTax = 0; // Pure 1099 sole proprietor is exempt from TN F&E
  } else if (stateCode === "IL") {
    scorpEntityTax = Math.round(Math.max(0, scorpPassThroughProfit) * 0.015);
    solePropEntityTax = 0;
  } else if (st.scorpRate > 0 || st.scorpMin > 0) {
    scorpEntityTax = Math.max(st.scorpMin || 0, Math.round(Math.max(0, scorpPassThroughProfit) * (st.scorpRate || 0)));
  }

  return {
    state: st,
    scorpEntityTax,
    solePropEntityTax,
    netExtraEntityTax: scorpEntityTax - solePropEntityTax
  };
}

export function runScorpSimulation(input) {
  // Neither net profit nor pass-through profit tells us gross receipts.
  const missing = unavailableState(input.stateCode) || unavailableState(input.state);
  if (missing) {
    return {
      status: "unavailable", reason: missing.note,
      inputs: { stateCode: missing.code, stateName: missing.name },
      // Preserve the published entity-tax lookup path without implying zero liability.
      comparison: { soleProp: { stateEntityTax: null }, sCorp: { stateEntityTax: null } },
      netAnnualSavings: null, verdict: null
    };
  }
  const netProfit = Math.max(20000, Math.min(2500000, Number(input.netProfit || 140000)));
  const filingStatus = ["single", "mfj", "hoh", "mfs"].includes(input.filingStatus) ? input.filingStatus : "single";
  const stateCode = STATE_RULES[input.stateCode] ? input.stateCode : "TX";
  const msaId = input.msaId || "NAT";
  const isSstb = Boolean(input.isSstb);
  const otherHouseholdIncome = Math.max(0, Number(input.otherHouseholdIncome || 0));
  const complianceCost = Math.max(0, Math.min(10000, Number(input.complianceCost ?? 1800)));
  const maxSolo401k = Boolean(input.maxSolo401k);

  const blsStudy = computeManyHatsSalary({
    hats: input.hats,
    msaId,
    percentile: input.percentile || "p50"
  });

  // Cap reasonable salary at net profit available after employer payroll taxes if business earns less than median W-2
  const maxFeasibleSalary = Math.max(15000, Math.floor((netProfit - complianceCost) / 1.0765));
  let salary = input.customSalary ? Number(input.customSalary) : blsStudy.recommendedSalary;
  const salaryCappedByProfit = salary > maxFeasibleSalary;
  salary = Math.max(15000, Math.min(salary, maxFeasibleSalary));

  // === 1. SOLE PROPRIETOR / SINGLE-MEMBER LLC ===
  const seBase = netProfit * TAX_2026.seBaseFactor;
  const spOasdi = Math.min(seBase, TAX_2026.ssWageBase) * TAX_2026.oasdiRate;
  const spMed = seBase * TAX_2026.medicareRate;
  const addlThresh = TAX_2026.addlMedThreshold[filingStatus];
  const spAddlMed = Math.max(0, seBase + otherHouseholdIncome - addlThresh) * TAX_2026.addlMedicareRate -
    Math.max(0, otherHouseholdIncome - addlThresh) * TAX_2026.addlMedicareRate;
  const spTotalSeTax = spOasdi + spMed + spAddlMed;
  const spHalfSeDed = (spOasdi + spMed) / 2;

  // Solo 401(k) capacity (Sole Prop)
  const sp401kEmp = maxSolo401k ? Math.min(TAX_2026.solo401kEmployeeMax, Math.max(0, netProfit - spHalfSeDed)) : 0;
  const sp401kErMax = Math.max(0, (netProfit - spHalfSeDed) * 0.20);
  const sp401kEr = maxSolo401k ? Math.min(sp401kErMax, Math.max(0, TAX_2026.solo401kTotalMax - sp401kEmp)) : 0;
  const sp401kTotal = sp401kEmp + sp401kEr;
  const sp401kCapacity = Math.min(TAX_2026.solo401kTotalMax, Math.min(TAX_2026.solo401kEmployeeMax, netProfit) + sp401kErMax);

  const stdDed = TAX_2026.stdDeduction[filingStatus];
  const spAgi = Math.max(0, netProfit + otherHouseholdIncome - spHalfSeDed - sp401kTotal);
  const spTaxableBeforeQbi = Math.max(0, spAgi - stdDed);
  const spQbiBase = Math.max(0, netProfit - spHalfSeDed - sp401kTotal);
  const spQbiDed = calcQbiDeduction({
    qbi: spQbiBase,
    taxableBeforeQbi: spTaxableBeforeQbi,
    w2Wages: 0,
    filingStatus,
    isSstb
  });
  const spFedIncomeTax = calcFederalIncomeTax(spTaxableBeforeQbi - spQbiDed, filingStatus);

  // === 2. S-CORPORATION ===
  const erOasdi = Math.min(salary, TAX_2026.ssWageBase) * (TAX_2026.oasdiRate / 2);
  const erMed = salary * (TAX_2026.medicareRate / 2);
  const erFica = erOasdi + erMed;
  const eeOasdi = erOasdi;
  const eeMed = erMed;
  const scAddlMed = Math.max(0, salary + otherHouseholdIncome - addlThresh) * TAX_2026.addlMedicareRate -
    Math.max(0, otherHouseholdIncome - addlThresh) * TAX_2026.addlMedicareRate;
  const futaSuta = TAX_2026.futaMax + TAX_2026.defaultSuta;
  const scTotalPayrollTax = erFica + eeOasdi + eeMed + scAddlMed + futaSuta;

  // Solo 401(k) capacity (S-Corp — strictly tied to W-2 wages!)
  const sc401kEmp = maxSolo401k ? Math.min(TAX_2026.solo401kEmployeeMax, salary) : 0;
  const sc401kErMax = salary * 0.25;
  const sc401kEr = maxSolo401k ? Math.min(sc401kErMax, Math.max(0, TAX_2026.solo401kTotalMax - sc401kEmp)) : 0;
  const sc401kTotal = sc401kEmp + sc401kEr;
  const sc401kCapacity = Math.min(TAX_2026.solo401kTotalMax, Math.min(TAX_2026.solo401kEmployeeMax, salary) + sc401kErMax);

  const scPassThrough = Math.max(0, netProfit - salary - erFica - futaSuta - complianceCost - sc401kEr);
  const stateDelta = calcStateEntityTaxDelta(stateCode, scPassThrough, netProfit, salary);

  // S-Corp entity tax reduces federal pass-through income
  const scPassThroughAfterStateEntity = Math.max(0, scPassThrough - stateDelta.scorpEntityTax);
  const scAgi = Math.max(0, salary - sc401kEmp + scPassThroughAfterStateEntity + otherHouseholdIncome);
  const scTaxableBeforeQbi = Math.max(0, scAgi - stdDed);
  const scQbiDed = calcQbiDeduction({
    qbi: scPassThroughAfterStateEntity,
    taxableBeforeQbi: scTaxableBeforeQbi,
    w2Wages: salary,
    filingStatus,
    isSstb
  });
  const scFedIncomeTax = calcFederalIncomeTax(scTaxableBeforeQbi - scQbiDed, filingStatus);

  // State personal income tax impact (marginal delta on adjusted taxable income)
  const spStatePersonalTax = Math.round(Math.max(0, spAgi - stdDed) * stateDelta.state.rate);
  const scStatePersonalTax = Math.round(Math.max(0, scAgi - stdDed) * stateDelta.state.rate);

  const spTotalBurden = Math.round(spTotalSeTax + spFedIncomeTax + spStatePersonalTax + stateDelta.solePropEntityTax);
  const scTotalBurden = Math.round(scTotalPayrollTax + scFedIncomeTax + scStatePersonalTax + stateDelta.scorpEntityTax + complianceCost);
  const netAnnualSavings = spTotalBurden - scTotalBurden;

  const grossSeFicaSavings = Math.round(spTotalSeTax - scTotalPayrollTax);
  const qbiDiff = Math.round(scQbiDed - spQbiDed); // negative = QBI wage drag; positive = W-2 wage unlock!
  const fedIncomeTaxDelta = Math.round(scFedIncomeTax - spFedIncomeTax);
  const solo401kShrinkage = Math.round(sp401kCapacity - sc401kCapacity);

  // Honest Verdict + Specific Warnings
  const traps = [];
  if (stateDelta.state.trap) {
    traps.push({
      severity: stateDelta.netExtraEntityTax > 1500 ? "critical" : "warning",
      title: stateDelta.state.trapHeadline || `${stateDelta.state.name} Entity Tax`,
      detail: `${stateDelta.state.note} Estimated extra entity-level tax: $${stateDelta.netExtraEntityTax.toLocaleString()}/yr.`
    });
  }
  if (qbiDiff < -1500) {
    traps.push({
      severity: "warning",
      title: `IRC § 199A QBI Wage-Drag Reduces Deduction by $${Math.abs(qbiDiff).toLocaleString()}`,
      detail: `Under 2026 OBBBA rules, your S-Corp W-2 salary ($${salary.toLocaleString()}) does not qualify for the 20% QBI deduction—reducing your federal QBI deduction from $${Math.round(spQbiDed).toLocaleString()} to $${Math.round(scQbiDed).toLocaleString()}.`
    });
  } else if (qbiDiff > 1500) {
    traps.push({
      severity: "positive",
      title: `W-2 Wage Unlock Adds +$${qbiDiff.toLocaleString()} in 2026 § 199A QBI Deduction`,
      detail: `Because your income exceeds the 2026 non-SSTB QBI threshold ($${TAX_2026.qbiThreshold[filingStatus].toLocaleString()}), paying W-2 officer wages unlocks QBI that a Sole Prop with $0 W-2 wages loses.`
    });
  }
  if (solo401kShrinkage > 3000) {
    traps.push({
      severity: "info",
      title: `Solo 401(k) Max Room Shrinks by $${solo401kShrinkage.toLocaleString()}/yr`,
      detail: `S-Corp employer 401(k) contributions are capped at 25% of W-2 salary ($${Math.round(sc401kCapacity).toLocaleString()} max vs. $${Math.round(sp401kCapacity).toLocaleString()} as Sole Prop).`
    });
  }
  if (salaryCappedByProfit) {
    traps.push({
      severity: "critical",
      title: "BLS Market Salary Exceeds Available Business Profit",
      detail: `Your local BLS May 2025 weighted salary ($${blsStudy.recommendedSalary.toLocaleString()}) exceeds net profit after overhead—leaving virtually no profit for S-Corp distributions.`
    });
  }

  let verdict = "STAY_LLC";
  let verdictTitle = "Do NOT Elect S-Corp Yet — It Loses or Barely Breaks Even";
  if (netAnnualSavings >= 2500 && !salaryCappedByProfit) {
    verdict = "ELECT_SCORP";
    verdictTitle = `Strong S-Corp Candidate — Est. +$${netAnnualSavings.toLocaleString()}/yr Net Savings`;
  } else if (netAnnualSavings >= 500 && !salaryCappedByProfit) {
    verdict = "BORDERLINE";
    verdictTitle = `Borderline (+$${netAnnualSavings.toLocaleString()}/yr) — Administrative Hassle May Outweigh Gain`;
  } else if (netAnnualSavings < 0) {
    verdict = "STAY_LLC";
    verdictTitle = `Warning: S-Corp Election LOSES Est. -$${Math.abs(netAnnualSavings).toLocaleString()}/yr`;
  }

  return {
    taxYear: 2026,
    lawBasis: "IRS Rev. Proc. 2025-32 & OBBBA (P.L. 119-21)",
    verdict,
    verdictTitle,
    netAnnualSavings,
    inputs: { netProfit, filingStatus, stateCode, stateName: stateDelta.state.name, msaId, isSstb, complianceCost, maxSolo401k },
    salaryUsed: salary,
    salaryCappedByProfit,
    blsStudy,
    traps,
    comparison: {
      soleProp: {
        seOrPayrollTax: Math.round(spTotalSeTax),
        qbiDeduction: Math.round(spQbiDed),
        fedIncomeTax: Math.round(spFedIncomeTax),
        statePersonalTax: spStatePersonalTax,
        stateEntityTax: stateDelta.solePropEntityTax,
        complianceCost: 0,
        solo401kUsed: Math.round(sp401kTotal),
        solo401kCapacity: Math.round(sp401kCapacity),
        totalTaxAndCost: spTotalBurden
      },
      sCorp: {
        w2Salary: salary,
        passThroughDistribution: Math.round(scPassThroughAfterStateEntity),
        seOrPayrollTax: Math.round(scTotalPayrollTax),
        qbiDeduction: Math.round(scQbiDed),
        fedIncomeTax: Math.round(scFedIncomeTax),
        statePersonalTax: scStatePersonalTax,
        stateEntityTax: stateDelta.scorpEntityTax,
        complianceCost,
        solo401kUsed: Math.round(sc401kTotal),
        solo401kCapacity: Math.round(sc401kCapacity),
        totalTaxAndCost: scTotalBurden
      },
      deltas: {
        grossSeFicaSavings,
        qbiDeductionDelta: qbiDiff,
        fedIncomeTaxDelta,
        extraStateEntityTax: stateDelta.netExtraEntityTax,
        complianceCost,
        solo401kShrinkage,
        netAnnualSavings
      }
    }
  };
}
