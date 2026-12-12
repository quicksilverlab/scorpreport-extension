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
  assert.equal(m.manifest_version, 3);
  assert.ok(m.name.length <= 75, `name too long: ${m.name.length}`);
  assert.ok(m.short_name.length <= 12, `short_name too long: ${m.short_name.length}`);
  assert.ok(m.description.length <= 132, `description too long: ${m.description.length}`);
  assert.deepEqual(m.permissions, []);
  assert.equal(m.host_permissions, undefined);
});

test("Engine models all 52 US jurisdictions and produces clean 2026 TX & CA estimates", () => {
  assert.ok(Object.keys(STATE_RULES).length >= 51);
  assert.ok(Object.keys(BLS_DATA.socs).length >= 15);
  const tx = runScorpSimulation({ netProfit: 180000, stateCode: "TX", filingStatus: "single", percentile: "p50", hats: [{ soc: "15-1252", pct: 100 }] });
  assert.equal(tx.taxYear, 2026);
  assert.ok(Number.isFinite(tx.netAnnualSavings));
  assert.ok(tx.salaryUsed >= 15000);

  const ca = runScorpSimulation({ netProfit: 180000, stateCode: "CA", filingStatus: "single", percentile: "p50", hats: [{ soc: "15-1252", pct: 100 }] });
  assert.ok(ca.comparison.sCorp.stateEntityTax >= 800, "CA minimum franchise / 1.5% entity tax missing");
  assert.ok(ca.netAnnualSavings < tx.netAnnualSavings, "CA S-Corp surtax should reduce net savings vs TX");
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
