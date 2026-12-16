const mongoose = require("mongoose");

const StateFactorSchema = new mongoose.Schema(
  {
    state: { type: String, required: true, trim: true },
    key: { type: String, required: true, unique: true }, // lower-case name, for matching
    factor: { type: Number, required: true, min: 0, max: 2, default: 1 },
  },
  { timestamps: true, collection: "state_factors" },
);

module.exports = mongoose.model("StateFactor", StateFactorSchema);
