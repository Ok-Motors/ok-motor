const mongoose = require("mongoose");

const BikePriceSchema = new mongoose.Schema(
  {
    make: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    exShowroom: { type: Number, required: true, min: 0 },
    rto: { type: Number, default: 0, min: 0 },
    insurance: { type: Number, default: 0, min: 0 },
    otherCharges: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true } },
);

BikePriceSchema.virtual("onRoad").get(function () {
  return this.exShowroom + this.rto + this.insurance + this.otherCharges;
});

BikePriceSchema.index({ make: 1, model: 1 }, { unique: true });

module.exports = mongoose.model("BikePrice", BikePriceSchema);
