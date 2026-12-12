// US State and Local S-Corp Entity Tax & Conformity Rules (2026)
// Explicitly models S-Corp entity-level surtaxes & minimum franchise fees that generic calculators miss.

export const STATE_RULES = {
  AL: { name: "Alabama", slug: "alabama", rate: 0.05, scorpRate: 0, scorpMin: 100, trap: false, note: "Recognizes federal S-Corp; annual Alabama Business Privilege Tax minimum $100 (exempt if net worth below statutory threshold)." },
  AK: { name: "Alaska", slug: "alaska", rate: 0, scorpRate: 0, scorpMin: 0, trap: false, note: "No state individual or S-Corp income tax." },
  AZ: { name: "Arizona", slug: "arizona", rate: 0.025, scorpRate: 0, scorpMin: 50, trap: false, note: "Flat 2.5% individual income tax; recognizes federal S-Corp ($50 minimum corporate filing fee)." },
  AR: { name: "Arkansas", slug: "arkansas", rate: 0.039, scorpRate: 0, scorpMin: 150, trap: false, note: "Recognizes S-Corp (requires Arkansas AR1103 election); $150 annual franchise tax." },
  CA: { name: "California", slug: "california", rate: 0.093, scorpRate: 0.015, scorpMin: 800, trap: true, trapHeadline: "California 1.5% S-Corp Franchise Tax ($800 Annual Minimum)", note: "California imposes a 1.5% entity-level franchise tax on S-Corp net income OR $800 minimum every year (whichever is greater). Also charges CA SDI (no wage cap) on W-2 officer wages." },
  CO: { name: "Colorado", slug: "colorado", rate: 0.044, scorpRate: 0, scorpMin: 0, trap: false, note: "Flat 4.4% individual income tax; recognizes federal S-Corp cleanly with no entity-level income tax." },
  CT: { name: "Connecticut", slug: "connecticut", rate: 0.055, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp; optional Pass-Through Entity Tax (PTET) available for SALT cap workaround." },
  DE: { name: "Delaware", slug: "delaware", rate: 0.066, scorpRate: 0, scorpMin: 300, trap: false, note: "Recognizes federal S-Corp; annual Delaware corporation franchise tax / LLC fee applies." },
  DC: { name: "District of Columbia", slug: "washington-dc", rate: 0.085, scorpRate: 0.0825, scorpMin: 250, trap: true, trapHeadline: "DC Does NOT Recognize S-Corps (8.25% Corporate Franchise Tax)", note: "District of Columbia taxes S-Corps like C-Corps at an 8.25% corporate franchise tax rate ($250 minimum; $1,000 if gross receipts > $1M) — often turning an S-Corp into a severe net loss." },
  FL: { name: "Florida", slug: "florida", rate: 0, scorpRate: 0, scorpMin: 0, trap: false, note: "No state individual or S-Corp income tax ($138.75–$150 annual Sunbiz report). One of the cleanest S-Corp states." },
  GA: { name: "Georgia", slug: "georgia", rate: 0.0519, scorpRate: 0, scorpMin: 50, trap: false, note: "Recognizes federal S-Corp; optional Georgia PTET election available for SALT deduction." },
  HI: { name: "Hawaii", slug: "hawaii", rate: 0.0825, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp; note Hawaii General Excise Tax (GET) applies to gross receipts regardless of entity type." },
  ID: { name: "Idaho", slug: "idaho", rate: 0.05695, scorpRate: 0, scorpMin: 20, trap: false, note: "Recognizes federal S-Corp cleanly ($20 permanent building fund fee)." },
  IL: { name: "Illinois", slug: "illinois", rate: 0.0495, scorpRate: 0.015, scorpMin: 0, trap: true, trapHeadline: "Illinois 1.5% Personal Property Replacement Tax (PPRT)", note: "Illinois imposes a 1.5% entity-level Personal Property Replacement Tax on S-Corp net income (on top of 4.95% personal tax). Must factor that 1.5% drag into S-Corp breakeven." },
  IN: { name: "Indiana", slug: "indiana", rate: 0.0295, scorpRate: 0, scorpMin: 0, trap: false, note: "Low flat state rate; recognizes federal S-Corp cleanly (plus county income tax)." },
  IA: { name: "Iowa", slug: "iowa", rate: 0.038, scorpRate: 0, scorpMin: 0, trap: false, note: "Flat 3.8% individual rate; recognizes federal S-Corp cleanly." },
  KS: { name: "Kansas", slug: "kansas", rate: 0.0558, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly." },
  KY: { name: "Kentucky", slug: "kentucky", rate: 0.035, scorpRate: 0, scorpMin: 175, trap: false, note: "Recognizes federal S-Corp; $175 annual Limited Liability Entity Tax (LLET) minimum." },
  LA: { name: "Louisiana", slug: "louisiana", rate: 0.03, scorpRate: 0, scorpMin: 0, trap: false, note: "Flat 3% individual tax; Louisiana allows S-Corp exclusion matching federal pass-through income." },
  ME: { name: "Maine", slug: "maine", rate: 0.0715, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly." },
  MD: { name: "Maryland", slug: "maryland", rate: 0.0575, scorpRate: 0, scorpMin: 300, trap: false, note: "Recognizes federal S-Corp; $300 annual SDAT personal property return filing fee plus county piggyback income tax." },
  MA: { name: "Massachusetts", slug: "massachusetts", rate: 0.05, scorpRate: 0, scorpMin: 456, trap: false, note: "Recognizes S-Corp with $456 minimum corporate excise tax; additional entity-level excise tax kicks in only above $6M total receipts." },
  MI: { name: "Michigan", slug: "michigan", rate: 0.0425, scorpRate: 0, scorpMin: 0, trap: false, note: "Flat 4.25% individual rate; recognizes federal S-Corp cleanly." },
  MN: { name: "Minnesota", slug: "minnesota", rate: 0.0785, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp; minimum fee applies only once MN property+payroll+sales exceed $1.22M." },
  MS: { name: "Mississippi", slug: "mississippi", rate: 0.04, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly (franchise tax phasing out)." },
  MO: { name: "Missouri", slug: "missouri", rate: 0.047, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly." },
  MT: { name: "Montana", slug: "montana", rate: 0.059, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly." },
  NE: { name: "Nebraska", slug: "nebraska", rate: 0.0455, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly." },
  NV: { name: "Nevada", slug: "nevada", rate: 0, scorpRate: 0, scorpMin: 350, trap: false, note: "No state income tax; note Nevada annual state business license + list fee (~$350/yr for LLCs, ~$650+ for corps)." },
  NH: {
    code: "NH", name: "New Hampshire", slug: "new-hampshire", available: false,
    title: "No estimate for New Hampshire",
    note: "A New Hampshire business tax comparison needs gross receipts and other business details that this calculator does not collect.",
    next: "Consider discussing these details with a CPA.",
    option: "New Hampshire (unavailable)"
  },
  NJ: { name: "New Jersey", slug: "new-jersey", rate: 0.0637, scorpRate: 0, scorpMin: 500, trap: true, trapHeadline: "New Jersey CBT Minimum Fee ($500+ Tiered by Gross Receipts)", note: "New Jersey imposes a tiered Corporation Business Tax minimum fee on S-Corps starting at $375–$500+ based on NJ gross receipts (higher tiers at $250k/$500k/$1M receipts)." },
  NM: { name: "New Mexico", slug: "new-mexico", rate: 0.059, scorpRate: 0, scorpMin: 50, trap: false, note: "Recognizes federal S-Corp ($50 corporate franchise fee)." },
  NY: { name: "New York (Outside NYC)", slug: "new-york", rate: 0.0685, scorpRate: 0, scorpMin: 25, trap: false, note: "Requires separate NY Form CT-6 election and small fixed-dollar minimum fee ($25–$4,500 by NY receipts). Note: If operating in New York City, select 'New York City' below — NYC's 8.85% GCT trap is huge!" },
  NYC: { name: "New York City (NY State + NYC)", slug: "new-york-city", rate: 0.1072, scorpRate: 0.0885, scorpMin: 25, trap: true, trapHeadline: "NYC 8.85% General Corporation Tax Trap (NYC Ignores S-Corp Election!)", note: "CRITICAL TRAP: New York City does NOT recognize federal or NY State S-Corp elections. NYC levies an 8.85% General Corporation Tax (GCT) on S-Corp net income (vs. 4% UBT on sole props/LLCs, which has a partial/full credit below ~$100k–$150k). For many NYC freelancers earning $90k–$250k, electing S-Corp LOSES thousands per year!" },
  NC: { name: "North Carolina", slug: "north-carolina", rate: 0.0399, scorpRate: 0, scorpMin: 200, trap: false, note: "Flat 3.99% individual rate; recognizes federal S-Corp ($200 minimum franchise tax)." },
  ND: { name: "North Dakota", slug: "north-dakota", rate: 0.0195, scorpRate: 0, scorpMin: 0, trap: false, note: "Very low state rate; recognizes federal S-Corp cleanly." },
  OH: { name: "Ohio", slug: "ohio", rate: 0.0275, scorpRate: 0, scorpMin: 0, trap: false, note: "Flat 2.75% rate + generous Ohio Business Income Deduction (BID: first $250k of business pass-through income 0% Ohio tax!)." },
  OK: { name: "Oklahoma", slug: "oklahoma", rate: 0.0475, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly." },
  OR: { name: "Oregon", slug: "oregon", rate: 0.099, scorpRate: 0, scorpMin: 150, trap: false, note: "Recognizes federal S-Corp; $150 annual corporate excise minimum tax." },
  PA: { name: "Pennsylvania", slug: "pennsylvania", rate: 0.0307, scorpRate: 0, scorpMin: 0, trap: false, note: "Flat 3.07% state rate; recognizes federal S-Corp cleanly (note Philadelphia BIRT if operating inside Philadelphia)." },
  RI: { name: "Rhode Island", slug: "rhode-island", rate: 0.0599, scorpRate: 0, scorpMin: 400, trap: true, trapHeadline: "Rhode Island $400 Annual S-Corp Minimum Corporate Tax", note: "Rhode Island imposes a flat $400 annual minimum corporate tax on S-Corps." },
  SC: { name: "South Carolina", slug: "south-carolina", rate: 0.06, scorpRate: 0, scorpMin: 25, trap: false, note: "Recognizes federal S-Corp; SC Active Trade or Business income qualifies for reduced 3% state pass-through rate." },
  SD: { name: "South Dakota", slug: "south-dakota", rate: 0, scorpRate: 0, scorpMin: 0, trap: false, note: "No state individual or S-Corp income tax." },
  TN: { name: "Tennessee", slug: "tennessee", rate: 0, scorpRate: 0.065, scorpMin: 100, trap: true, trapHeadline: "Tennessee 6.5% Excise Tax on S-Corp Net Earnings", note: "Tennessee has 0% personal income tax, but levies a 6.5% Excise Tax on LLC/S-Corp net earnings after the $50,000 standard excise deduction (plus Franchise Tax min $100). Because reasonable W-2 wages reduce excise-taxable profit, W-2 calibration is critical in TN." },
  TX: { name: "Texas", slug: "texas", rate: 0, scorpRate: 0, scorpMin: 0, trap: false, note: "No state individual income tax, and Texas Franchise Tax has a $2.47M No-Tax-Due revenue threshold. Premier S-Corp state." },
  UT: { name: "Utah", slug: "utah", rate: 0.045, scorpRate: 0, scorpMin: 0, trap: false, note: "Flat 4.5% rate; recognizes federal S-Corp cleanly." },
  VT: { name: "Vermont", slug: "vermont", rate: 0.076, scorpRate: 0, scorpMin: 250, trap: false, note: "Recognizes federal S-Corp; $250 minimum entity tax." },
  VA: { name: "Virginia", slug: "virginia", rate: 0.0575, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly with no entity-level income tax." },
  WA: { name: "Washington", slug: "washington", rate: 0, scorpRate: 0, scorpMin: 0, trap: false, note: "No state individual or S-Corp income tax (WA B&O tax applies to gross receipts equally for LLCs and S-Corps)." },
  WV: { name: "West Virginia", slug: "west-virginia", rate: 0.0482, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly." },
  WI: { name: "Wisconsin", slug: "wisconsin", rate: 0.053, scorpRate: 0, scorpMin: 0, trap: false, note: "Recognizes federal S-Corp cleanly." },
  WY: { name: "Wyoming", slug: "wyoming", rate: 0, scorpRate: 0, scorpMin: 60, trap: false, note: "No state individual or S-Corp income tax ($60 annual report minimum)." }
};

// A saved state name or slug must not fall through to the Texas default.
export function unavailableState(value) {
  const key = String(value ?? "").trim().toLowerCase().replace(/\s+/g, "-");
  return key === "nh" || key === STATE_RULES.NH.slug ? STATE_RULES.NH : null;
}

export function findStateBySlug(slug) {
  for (const [code, info] of Object.entries(STATE_RULES)) {
    if (info.slug === slug) return { code, ...info };
  }
  return null;
}
