// Usage: node scripts/importBikePrices.js [--dry]
// Loads scripts/data/bikePrices.json (flat: one row per bike+year) into BikePrice,
// one document per bike with a prices[] array. Also converts old flat documents.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");
const BikePrice = require("../models/BikePrice");
const rows = require("./data/bikePrices.json");

const bikes = new Map();
for (const r of rows) {
  const k = [r.make, r.model, r.variant].join("|");
  if (!bikes.has(k)) bikes.set(k, { make: r.make, model: r.model, variant: r.variant, photoUrl: r.photoUrl, prices: [] });
  bikes.get(k).prices.push({ year: r.year, exShowroom: r.exShowroom });
}

(async () => {
  if (process.argv.includes("--dry")) return console.log(bikes.size, "bikes,", rows.length, "price rows");
  await mongoose.connect(process.env.MONGO_URI);
  await BikePrice.collection.deleteMany({ prices: { $exists: false } }); // old flat docs
  for (const n of ["make_1_model_1", "make_1_model_1_variant_1_year_1"]) await BikePrice.collection.dropIndex(n).catch(() => {});
  await BikePrice.syncIndexes();
  const res = await BikePrice.bulkWrite(
    [...bikes.values()].map(({ prices, ...b }) => ({
      updateOne: { filter: { make: b.make, model: b.model, variant: b.variant }, update: { $set: { photoUrl: b.photoUrl, prices: prices.sort((a, c) => a.year - c.year) }, $setOnInsert: { make: b.make, model: b.model, variant: b.variant } }, upsert: true },
    })),
  );
  console.log("inserted", res.upsertedCount, "updated", res.modifiedCount, "total bikes", await BikePrice.countDocuments());
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
