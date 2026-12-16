const mongoose = require("mongoose");

// every valuation request, successful or not; no personal data
const ValuationRequestSchema = new mongoose.Schema(
  {
    input: { type: mongoose.Schema.Types.Mixed },
    vehicle: { make: String, model: String, variant: String, year: Number },
    fair: Number,
    good: Number,
    excellent: Number,
    breakdown: { type: mongoose.Schema.Types.Mixed },
    errorCode: String,
    actualSalePrice: { type: Number, min: 0 },
    saleRecordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    saleRecordedAt: Date,
  },
  { timestamps: true },
);
ValuationRequestSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ValuationRequest", ValuationRequestSchema);
