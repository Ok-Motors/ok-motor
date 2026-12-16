// The one bike valuation function. Website, API and reports all go through this.
// Pure: every number comes from `config` (stored in DB, editable by admin).

class ValuationError extends Error {
  constructor(message, status = 400, code = "INVALID_INPUT") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const stateKey = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

// calendar months, clamped to month end (31 Aug + 6 months = 28/29 Feb)
function addMonths(date, months) {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(date.getUTCDate(), lastDay)));
}

// "today" in India, as a UTC-midnight date
const todayIST = () =>
  new Date(new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10));

function parseInput(body, today = todayIST()) {
  const { variant_id, registration_date, km_run, state, owner_count } = body || {};
  if (!/^[a-f0-9]{24}$/i.test(String(variant_id || "")))
    throw new ValuationError("Unknown variant", 404, "UNKNOWN_VARIANT");

  const text = String(registration_date || "");
  const date = new Date(`${text}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || isNaN(date) || date.toISOString().slice(0, 10) !== text)
    throw new ValuationError("registration_date must be a real date (YYYY-MM-DD)");
  if (date > today) throw new ValuationError("registration_date cannot be in the future");

  const km = Number(km_run);
  if (km_run === "" || km_run === null || km_run === undefined || !Number.isFinite(km))
    throw new ValuationError("km_run is required");
  if (km < 0) throw new ValuationError("km_run cannot be negative");

  const owners = Number(owner_count);
  if (!Number.isInteger(owners) || owners < 1)
    throw new ValuationError("owner_count must be a whole number, 1 or more");

  return { variantId: String(variant_id), date, km, state: stateKey(state), owners };
}

function ageInYears(reg, today) {
  let years = today.getUTCFullYear() - reg.getUTCFullYear();
  if (addMonths(reg, years * 12) > today) years--;
  const from = addMonths(reg, years * 12);
  const to = addMonths(reg, (years + 1) * 12);
  return years + (today - from) / (to - from);
}

function ageFactor(reg, today, config) {
  // bands include their upper edge: exactly 6 months old is still "0 to 6 months"
  const band = config.ageBands.find((b) => today <= addMonths(reg, b.maxMonths));
  if (band) return band.factor;
  const last = config.ageBands[config.ageBands.length - 1];
  const extraYears = ageInYears(reg, today) - last.maxMonths / 12;
  return Math.max(config.ageFloor, last.factor * config.ageDecayRate ** extraYears);
}

function calculate({ exShowroom, date, km, state, owners }, config, stateFactors = [], today = todayIST()) {
  if (!(exShowroom > 0))
    throw new ValuationError("Ex-showroom price is not available", 422, "PRICE_MISSING");

  const age = ageInYears(date, today);
  const age_factor = ageFactor(date, today, config);

  const expected_km = age * config.kmPerYear;
  const extra_km = Math.max(0, km - expected_km);
  const km_factor =
    1 - Math.min(config.kmPenaltyCap, (extra_km / config.kmPenaltyStep) * config.kmPenalty);

  // unknown or missing state is always 1.00
  const match = stateFactors.find((s) => stateKey(s.state) === stateKey(state) && stateKey(state));
  const state_factor = match ? match.factor : 1;

  const list = config.ownerFactors; // [1st, 2nd, 3rd, 4th or more]
  const owner_factor = list[Math.min(owners, list.length) - 1];

  const raw = exShowroom * age_factor * km_factor * state_factor * owner_factor;
  const round = (v) => Math.round(v / 100) * 100;

  return {
    fair: round(raw * config.fairMultiplier),
    good: round(raw * config.goodMultiplier),
    excellent: round(raw),
    breakdown: {
      ex_showroom_price: exShowroom,
      age_in_years: Math.round(age * 1000) / 1000,
      age_factor,
      expected_km: Math.round(expected_km),
      extra_km: Math.round(extra_km),
      km_factor,
      state_factor,
      owner_factor,
      good_multiplier: config.goodMultiplier,
      fair_multiplier: config.fairMultiplier,
    },
  };
}

module.exports = { calculate, parseInput, ageInYears, ageFactor, addMonths, todayIST, stateKey, ValuationError };
