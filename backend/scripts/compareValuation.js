// Old website formula vs new formula for 20 real bikes, for approval before go-live.
// Usage: node scripts/compareValuation.js   (reads scripts/data/bikePrices.json, no DB)
const fs = require("fs");
const path = require("path");
const { calculate } = require("../utils/valuation");
const config = require("../config/valuationDefaults");
const rows = require("./data/bikePrices.json");

const today = new Date("2026-12-16T00:00:00Z");

// copy of the formula the website used before (kept only for this comparison)
function oldValue(price, regYear, km) {
  const age = Math.max(0, today.getUTCFullYear() - regYear);
  const ageF = age === 0 ? 0.9 : Math.max(0.2, 0.85 * Math.pow(0.92, age - 1));
  const diff = km - Math.max(1, age) * 9000;
  let kmF = 1;
  if (diff > 0) kmF = Math.max(0.8, 1 - diff / 500000);
  else if (diff < 0 && age > 0) kmF = Math.min(1.04, 1 + Math.abs(diff) / 500000);
  const good = price * ageF * kmF;
  const r = (v) => Math.round(v / 100) * 100;
  return { good: r(good), excellent: r(good * 1.049) };
}

// [registration date, km, owners]: spread over ages, usage and owners
const cases = [
  ["2026-09-01", 2500, 1], ["2026-03-10", 7000, 1], ["2025-08-01", 12000, 1], ["2025-01-15", 30000, 1], ["2024-10-05", 18000, 2],
  ["2024-02-20", 45000, 1], ["2023-07-01", 30000, 1], ["2023-02-01", 60000, 2], ["2022-08-12", 40000, 1], ["2022-01-25", 28000, 1],
  ["2021-06-30", 55000, 2], ["2021-03-03", 90000, 3], ["2020-05-05", 50000, 1], ["2019-09-09", 70000, 2], ["2018-04-18", 65000, 1],
  ["2017-07-07", 110000, 3], ["2016-02-02", 80000, 2], ["2015-10-10", 60000, 1], ["2013-05-05", 95000, 4], ["2011-01-01", 100000, 4],
];

const bikes = [...new Set(rows.map((r) => `${r.make}|${r.model}|${r.variant}`))];
const used = new Set();
const out = cases.map(([date, km, owners], i) => {
  const year = Number(date.slice(0, 4));
  // walk the list in big steps so the sample covers many makes
  let k = (i * 47) % bikes.length;
  let row;
  for (let n = 0; n < bikes.length && !row; n++, k = (k + 1) % bikes.length)
    if (!used.has(k)) row = rows.find((r) => `${r.make}|${r.model}|${r.variant}` === bikes[k] && r.year === year);
  used.add((k - 1 + bikes.length) % bikes.length);
  const before = oldValue(row.exShowroom, year, km);
  const after = calculate({ exShowroom: row.exShowroom, date: new Date(date), km, state: "", owners }, config, [], today);
  const pct = (a, b) => `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)}%`;
  return {
    bike: `${row.make} ${row.model} ${row.variant}`.trim(), date, km, owners, exShowroom: row.exShowroom,
    oldGood: before.good, newGood: after.good, goodChange: pct(after.good, before.good),
    oldExcellent: before.excellent, newExcellent: after.excellent, newFair: after.fair,
  };
});

const head = Object.keys(out[0]);
const csv = [head.join(","), ...out.map((r) => head.map((h) => `"${r[h]}"`).join(","))].join("\n");
const file = path.join(__dirname, "../../docs/valuation-old-vs-new.csv");
fs.writeFileSync(file, csv);
console.table(out.map(({ oldExcellent, newExcellent, newFair, ...r }) => r));
console.log("Saved", file);
