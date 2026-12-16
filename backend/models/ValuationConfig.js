const mongoose = require("mongoose");

const factor = { type: Number, required: true, min: 0, max: 2 };

const ValuationConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: "bike", unique: true },
    ageBands: {
      type: [{ _id: false, maxMonths: { type: Number, required: true, min: 1 }, factor }],
      validate: [
        (v) => v.length > 0 && v.every((b, i) => i === 0 || b.maxMonths > v[i - 1].maxMonths),
        "Age bands must be in increasing order of months",
      ],
    },
    ageDecayRate: factor,
    ageFloor: factor,
    kmPerYear: { type: Number, required: true, min: 0 },
    kmPenaltyStep: { type: Number, required: true, min: 1 },
    kmPenalty: factor,
    kmPenaltyCap: factor,
    ownerFactors: {
      type: [factor],
      validate: [(v) => v.length === 4, "Give 4 owner factors: 1st, 2nd, 3rd, 4th or more"],
    },
    goodMultiplier: factor,
    fairMultiplier: factor,
  },
  { timestamps: true },
);

module.exports = mongoose.model("ValuationConfig", ValuationConfigSchema);
