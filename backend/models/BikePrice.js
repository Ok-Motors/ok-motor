const mongoose = require("mongoose");

// one document per vehicle (make + model + variant), prices per year inside.
// Holds bikes and cars; old docs without `type` are bikes.
const PriceSchema = new mongoose.Schema(
  {
    year: { type: Number, required: true },
    exShowroom: { type: Number, required: true, min: 0 },
    rto: { type: Number, default: 0, min: 0 },
    insurance: { type: Number, default: 0, min: 0 },
    otherCharges: { type: Number, default: 0, min: 0 },
  },
  { _id: false, toJSON: { virtuals: true } },
);
PriceSchema.virtual("onRoad").get(function () {
  return this.exShowroom + this.rto + this.insurance + this.otherCharges;
});

const BikePriceSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["bike", "car"], default: "bike" },
    make: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    variant: { type: String, default: "", trim: true },
    photoUrl: { type: String, default: "" },
    prices: { type: [PriceSchema], default: [] },
  },
  { timestamps: true },
);

BikePriceSchema.index({ make: 1, model: 1, variant: 1 }, { unique: true });

module.exports = mongoose.model("BikePrice", BikePriceSchema);
