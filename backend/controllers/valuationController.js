const BikePrice = require("../models/BikePrice");
const ValuationConfig = require("../models/ValuationConfig");
const StateFactor = require("../models/StateFactor");
const ValuationRequest = require("../models/ValuationRequest");
const DEFAULTS = require("../config/valuationDefaults");
const { calculate, parseInput, stateKey, ValuationError } = require("../utils/valuation");

const getConfig = () =>
  ValuationConfig.findOneAndUpdate(
    { key: "bike" },
    { $setOnInsert: DEFAULTS },
    { upsert: true, new: true },
  ).lean();

const fail = (res, err) => {
  const status = err.status || (err.name === "ValidationError" || err.name === "CastError" ? 400 : 500);
  if (status === 500) console.error("Valuation error:", err);
  res.status(status).json({
    success: false,
    code: err.code,
    message: status === 500 ? "Server error" : err.message,
  });
};

// public
exports.valuate = async (req, res) => {
  const { variant_id, registration_date, km_run, state, owner_count } = req.body || {};
  const record = { input: { variant_id, registration_date, km_run, state, owner_count } };
  try {
    const input = parseInput(req.body);
    const bike = await BikePrice.findById(input.variantId).lean();
    if (!bike) throw new ValuationError("Unknown variant", 404, "UNKNOWN_VARIANT");
    if (bike.type === "car") throw new ValuationError("Only bikes are supported");

    const year = input.date.getUTCFullYear();
    record.vehicle = { make: bike.make, model: bike.model, variant: bike.variant, year };
    const price = bike.prices.find((p) => p.year === year); // never borrow another year
    if (!price)
      throw new ValuationError(
        `Ex-showroom price for ${bike.make} ${bike.model} ${bike.variant} (${year}) is not available yet`,
        422,
        "PRICE_MISSING",
      );

    const [config, states] = await Promise.all([getConfig(), StateFactor.find().lean()]);
    const result = calculate({ ...input, exShowroom: price.exShowroom }, config, states);
    const saved = await ValuationRequest.create({ ...record, ...result });
    res.json({ success: true, request_id: saved._id, ...result });
  } catch (err) {
    await ValuationRequest.create({ ...record, errorCode: err.code || "ERROR" }).catch(() => {});
    fail(res, err);
  }
};

// public: state names for the website dropdown
exports.listStates = async (req, res) => {
  try {
    res.json({ success: true, data: await StateFactor.find().sort({ state: 1 }).lean() });
  } catch (err) {
    fail(res, err);
  }
};

// ---- admin only below ----
const wrap = (fn) => async (req, res) => {
  try {
    res.json({ success: true, data: await fn(req) });
  } catch (err) {
    fail(res, err);
  }
};

exports.readConfig = wrap(() => getConfig());

exports.updateConfig = wrap(async (req) => {
  await getConfig();
  const doc = await ValuationConfig.findOne({ key: "bike" });
  for (const k of Object.keys(DEFAULTS)) if (k in req.body) doc[k] = req.body[k];
  await doc.save(); // runs all validators
  return doc;
});

exports.saveState = wrap(async (req) => {
  const state = String(req.body.state || "").trim();
  if (!state) throw new ValuationError("State name is required");
  return StateFactor.findOneAndUpdate(
    { key: stateKey(state) },
    { state, key: stateKey(state), factor: req.body.factor },
    { upsert: true, new: true, runValidators: true },
  );
});

exports.removeState = wrap((req) => StateFactor.findByIdAndDelete(req.params.id));

exports.listRequests = wrap((req) =>
  ValuationRequest.find(req.query.all ? {} : { errorCode: null })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean(),
);

exports.recordSale = wrap(async (req) => {
  const price = req.body.actual_sale_price;
  const clear = price === null || price === "";
  if (!clear && !(Number(price) > 0)) throw new ValuationError("Sale price must be more than 0");
  const doc = await ValuationRequest.findByIdAndUpdate(
    req.params.id,
    clear
      ? { $unset: { actualSalePrice: 1 }, saleRecordedBy: req.user._id, saleRecordedAt: new Date() }
      : { actualSalePrice: Number(price), saleRecordedBy: req.user._id, saleRecordedAt: new Date() },
    { new: true },
  );
  if (!doc) throw new ValuationError("Request not found", 404);
  return doc;
});

// bike variant + year gaps, from the variant's first known year to this year
exports.missingPrices = wrap(async () => {
  const [bikes, asked] = await Promise.all([
    BikePrice.find({ type: { $ne: "car" } }).sort({ make: 1, model: 1, variant: 1 }).lean(),
    ValuationRequest.find({ errorCode: "PRICE_MISSING" }, "input vehicle").lean(),
  ]);
  const demand = {};
  for (const r of asked) {
    const k = `${r.input?.variant_id}|${r.vehicle?.year}`;
    demand[k] = (demand[k] || 0) + 1;
  }
  const thisYear = new Date().getFullYear();
  const rows = [];
  for (const b of bikes) {
    const have = new Set(b.prices.filter((p) => p.exShowroom > 0).map((p) => p.year));
    const asks = asked.filter((r) => r.input?.variant_id === String(b._id)).map((r) => r.vehicle?.year);
    const first = Math.min(...have, ...asks, thisYear);
    for (let year = first; year <= thisYear; year++)
      if (!have.has(year))
        rows.push({
          variant_id: b._id, make: b.make, model: b.model, variant: b.variant, year,
          requested: demand[`${b._id}|${year}`] || 0,
        });
  }
  return rows.sort((a, b) => b.requested - a.requested);
});

exports.addPrice = wrap(async (req) => {
  const year = Number(req.body.year);
  const exShowroom = Number(req.body.exShowroom);
  if (!Number.isInteger(year) || year < 1990 || year > new Date().getFullYear())
    throw new ValuationError("Enter a valid year");
  if (!(exShowroom > 0)) throw new ValuationError("Ex-showroom price must be more than 0");
  // only adds a year that is not there yet; editing stays on the Vehicle Prices page
  const bike = await BikePrice.findOneAndUpdate(
    { _id: req.body.variant_id, "prices.year": { $ne: year } },
    { $push: { prices: { $each: [{ year, exShowroom }], $sort: { year: 1 } } } },
    { new: true },
  );
  if (!bike) throw new ValuationError("Variant not found, or that year already has a price", 409);
  return bike;
});
