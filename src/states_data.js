// Jurisdiction labels for old links and saved scenarios. No rates during review.
const jurisdictions = [
  ["AL", "Alabama", "alabama"],
  ["AK", "Alaska", "alaska"],
  ["AZ", "Arizona", "arizona"],
  ["AR", "Arkansas", "arkansas"],
  ["CA", "California", "california"],
  ["CO", "Colorado", "colorado"],
  ["CT", "Connecticut", "connecticut"],
  ["DE", "Delaware", "delaware"],
  ["DC", "District of Columbia", "washington-dc"],
  ["FL", "Florida", "florida"],
  ["GA", "Georgia", "georgia"],
  ["HI", "Hawaii", "hawaii"],
  ["ID", "Idaho", "idaho"],
  ["IL", "Illinois", "illinois"],
  ["IN", "Indiana", "indiana"],
  ["IA", "Iowa", "iowa"],
  ["KS", "Kansas", "kansas"],
  ["KY", "Kentucky", "kentucky"],
  ["LA", "Louisiana", "louisiana"],
  ["ME", "Maine", "maine"],
  ["MD", "Maryland", "maryland"],
  ["MA", "Massachusetts", "massachusetts"],
  ["MI", "Michigan", "michigan"],
  ["MN", "Minnesota", "minnesota"],
  ["MS", "Mississippi", "mississippi"],
  ["MO", "Missouri", "missouri"],
  ["MT", "Montana", "montana"],
  ["NE", "Nebraska", "nebraska"],
  ["NV", "Nevada", "nevada"],
  ["NH", "New Hampshire", "new-hampshire"],
  ["NJ", "New Jersey", "new-jersey"],
  ["NM", "New Mexico", "new-mexico"],
  ["NY", "New York (Outside NYC)", "new-york"],
  ["NYC", "New York City (NY State + NYC)", "new-york-city"],
  ["NC", "North Carolina", "north-carolina"],
  ["ND", "North Dakota", "north-dakota"],
  ["OH", "Ohio", "ohio"],
  ["OK", "Oklahoma", "oklahoma"],
  ["OR", "Oregon", "oregon"],
  ["PA", "Pennsylvania", "pennsylvania"],
  ["RI", "Rhode Island", "rhode-island"],
  ["SC", "South Carolina", "south-carolina"],
  ["SD", "South Dakota", "south-dakota"],
  ["TN", "Tennessee", "tennessee"],
  ["TX", "Texas", "texas"],
  ["UT", "Utah", "utah"],
  ["VT", "Vermont", "vermont"],
  ["VA", "Virginia", "virginia"],
  ["WA", "Washington", "washington"],
  ["WV", "West Virginia", "west-virginia"],
  ["WI", "Wisconsin", "wisconsin"],
  ["WY", "Wyoming", "wyoming"],
];

export const PAUSE = "ScorpReport estimates are paused. Check any previous comparison with a tax professional.";

function reason(code) {
  if (code === "CA") return "The prior comparison omitted possible California LLC charges.";
  if (code === "TX") return "The prior Texas guide used an outdated revenue threshold.";
  if (code === "NH") return "The comparison needs gross receipts and additional business details.";
  return PAUSE;
}

export const STATE_RULES = Object.freeze(Object.fromEntries(
  jurisdictions.map(([code, name, slug]) => [code, Object.freeze({
    code, name, slug, available: false, title: "No estimate for " + name,
    option: name + " (unavailable)", note: reason(code),
    next: "Review the entity, year, revenue and profit or loss with a CPA."
  })])
));

export function findStateBySlug(slug) {
  return Object.values(STATE_RULES).find(s => s.slug === slug) ?? null;
}

export function unavailableState(value) {
  if (typeof value !== "string") return null;
  const slug = value.trim().toLowerCase().replace(/\s+/g, "-");
  const code = slug.toUpperCase();
  return Object.hasOwn(STATE_RULES, code) ? STATE_RULES[code] : findStateBySlug(slug);
}
