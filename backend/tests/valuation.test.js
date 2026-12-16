const test = require("node:test");
const assert = require("node:assert");
const { calculate, parseInput, addMonths } = require("../utils/valuation");
const config = require("../config/valuationDefaults");

const today = new Date("2026-12-16T00:00:00Z");
const day = 86400000;
const ago = (months, extraDays = 0) => new Date(addMonths(today, -months) - extraDays * day);
const run = (over = {}, states = []) =>
  calculate({ exShowroom: 100000, date: ago(3), km: 0, state: "", owners: 1, ...over }, config, states, today);

test("every age boundary", () => {
  const cases = [
    [ago(0), 0.95], [ago(6), 0.95], [ago(6, 1), 0.85],
    [ago(12), 0.85], [ago(12, 1), 0.8],
    [ago(24), 0.8], [ago(24, 1), 0.7],
    [ago(36), 0.7], [ago(36, 1), 0.6],
    [ago(48), 0.6], [ago(48, 1), 0.5],
    [ago(60), 0.5],
  ];
  for (const [date, want] of cases) assert.strictEqual(run({ date }).breakdown.age_factor, want, date.toISOString());
  const justOver = run({ date: ago(60, 1) }).breakdown.age_factor;
  assert.ok(justOver < 0.5 && justOver > 0.499);
  assert.ok(Math.abs(run({ date: ago(84) }).breakdown.age_factor - 0.5 * 0.92 ** 2) < 1e-9);
  assert.strictEqual(run({ date: ago(360) }).breakdown.age_factor, 0.15);
});

test("km factor and 15% cap", () => {
  const date = ago(24); // expected 20,000 km
  assert.strictEqual(run({ date, km: 20000 }).breakdown.km_factor, 1);
  assert.ok(Math.abs(run({ date, km: 30000 }).breakdown.km_factor - 0.97) < 1e-9);
  assert.strictEqual(run({ date, km: 70000 }).breakdown.km_factor, 0.85);
  assert.strictEqual(run({ date, km: 900000 }).breakdown.km_factor, 0.85);
});

test("owner counts", () => {
  for (const [owners, want] of [[1, 1], [2, 0.93], [3, 0.87], [4, 0.8], [9, 0.8]])
    assert.strictEqual(run({ owners }).breakdown.owner_factor, want);
});

test("state: match, missing and unknown", () => {
  const states = [{ state: "Bihar", factor: 0.9 }];
  assert.strictEqual(run({ state: " bihar " }, states).breakdown.state_factor, 0.9);
  assert.strictEqual(run({ state: "" }, states).breakdown.state_factor, 1);
  assert.strictEqual(run({ state: undefined }, states).breakdown.state_factor, 1);
  assert.strictEqual(run({ state: "Goa" }, states).breakdown.state_factor, 1);
});

test("good, fair and rounding to 100", () => {
  const r = run({ exShowroom: 87654 }); // 87654 * 0.95 = 83271.3
  assert.deepStrictEqual([r.excellent, r.good, r.fair], [83300, 79100, 70800]);
});

test("missing price is an error, never a guess", () => {
  for (const exShowroom of [undefined, null, 0])
    assert.throws(() => run({ exShowroom }), { code: "PRICE_MISSING", status: 422 });
});

test("input validation", () => {
  const ok = { variant_id: "a".repeat(24), registration_date: "2024-05-01", km_run: 0, owner_count: 1 };
  assert.strictEqual(parseInput(ok, today).state, "");
  assert.strictEqual(parseInput({ ...ok, registration_date: "2026-12-16" }, today).km, 0);
  for (const bad of [
    { km_run: -1 }, { km_run: "" }, { km_run: "abc" },
    { registration_date: "2026-12-17" }, { registration_date: "2025-02-30" },
    { owner_count: 0 }, { owner_count: 1.5 },
  ])
    assert.throws(() => parseInput({ ...ok, ...bad }, today), { status: 400 }, JSON.stringify(bad));
  assert.throws(() => parseInput({ ...ok, variant_id: "xyz" }, today), { code: "UNKNOWN_VARIANT" });
});
