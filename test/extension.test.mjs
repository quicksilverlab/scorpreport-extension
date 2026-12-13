import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runScorpSimulation, calcStateEntityTaxDelta } from "../src/tax_engine.js";
import { STATE_RULES } from "../src/states_data.js";
import { buildCpaBriefMarkdown } from "../popup.js";

const ROOT = resolve(import.meta.dirname, "..");

test("Manifest strictly obeys Chrome Web Store caps and requests ZERO permissions", () => {
  const m = JSON.parse(readFileSync(join(ROOT, "manifest.json"), "utf8"));
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.equal(m.version, pkg.version.split("-")[0]);
  assert.match(m.version_name, /safety/);
  assert.equal(m.manifest_version, 3);
  assert.ok(m.name.length <= 75, `name too long: ${m.name.length}`);
  assert.ok(m.short_name.length <= 12, `short_name too long: ${m.short_name.length}`);
  assert.ok(m.description.length <= 132, `description too long: ${m.description.length}`);
  assert.deepEqual(m.permissions, []);
  assert.equal(m.host_permissions, undefined);
});

test("every jurisdiction and saved slug withholds results, including the state-only API", () => {
  assert.equal(Object.keys(STATE_RULES).length, 52);
  for (const [code, info] of Object.entries(STATE_RULES)) {
    assert.equal(info.available, false);
    assert.equal(info.rate, undefined);
    for (const state of [code, info.slug, code.toLowerCase(), " " + info.slug + " "]) {
      const result = runScorpSimulation({ stateCode: state, netProfit: 225398 });
      assert.equal(result.status, "unavailable");
      assert.equal(result.inputs.stateCode, code);
      assert.equal(result.netAnnualSavings, null);
      assert.equal(result.verdict, null);
      assert.deepEqual(result.comparison, { soleProp: { stateEntityTax: null }, sCorp: { stateEntityTax: null } });
      const delta = calcStateEntityTaxDelta(state, 80000, 150000, 70000);
      assert.equal(delta.status, "unavailable");
      assert.deepEqual([delta.netExtraEntityTax, delta.scorpEntityTax, delta.solePropEntityTax], [null, null, null]);
    }
  }
});

test("no defaults, raw values, stale results or misleading zeroes", () => {
  for (const input of [null, {}, { stateCode: "TX", state: "CA" }, { state: "constructor" },
    { stateCode: "?" }, { netProfit: -225398 }, { netProfit: "" }, { netProfit: "(225398)" }]) {
    const result = runScorpSimulation(input);
    assert.equal(result.status, "unavailable");
    assert.equal(result.inputs.stateCode, null);
    assert.equal(result.verdict, null);
    assert.equal(result.netAnnualSavings, null);
    assert.doesNotMatch(JSON.stringify(result), /225398|ELECT_SCORP|STAY_LLC/);
  }
  assert.match(runScorpSimulation({ state: "CA" }).reason, /LLC charges/);
  assert.match(runScorpSimulation({ state: "TX" }).reason, /outdated/);
});

test("popup cannot display a saved result or copy an earlier comparison", () => {
  const html = readFileSync(join(ROOT, "popup.html"), "utf8");
  assert.doesNotMatch(html, /<(?:script|iframe|form|input|button|object|embed|link[^>]*preload)\b|\son\w+=/i);
  assert.match(html, /Estimates are paused/);
  assert.match(html, /California LLC/);
  assert.match(html, /Texas revenue/);
  assert.equal(html.match(/<a\s/g).length, 1);
  assert.match(html, /href="https:\/\/scorpreport\.com\/review\.txt" target="_blank" rel="noopener noreferrer"/);
  assert.equal(buildCpaBriefMarkdown({ verdict: "ELECT_SCORP", netAnnualSavings: 9999 }), null);
});

test("Privacy guarantee: zero network calls anywhere in extension JS", () => {
  const forbidden = /\b(?:fetch\s*\(|XMLHttpRequest|WebSocket|navigator\.sendBeacon)\b/;
  for (const f of ["popup.js", "src/tax_engine.js", "src/bls_data.js", "src/states_data.js"]) {
    const code = readFileSync(join(ROOT, f), "utf8");
    assert.doesNotMatch(code, forbidden, `Unexpected network API in ${f}`);
  }
});
