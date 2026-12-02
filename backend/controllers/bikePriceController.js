const BikePrice = require("../models/BikePrice");

const canEdit = (req, res) => {
  if (["admin", "staff"].includes(req.user.role)) return true;
  res.status(403).json({ success: false, message: "Forbidden" });
  return false;
};

const FIELDS = ["make", "model", "exShowroom", "rto", "insurance", "otherCharges"];
const pick = (body) =>
  Object.fromEntries(FIELDS.filter((k) => k in body).map((k) => [k, body[k]]));

const fail = (res, err) =>
  res.status(err.code === 11000 ? 409 : 500).json({
    success: false,
    message: err.code === 11000 ? "This make/model already exists" : err.message,
  });

exports.list = async (req, res) => {
  try {
    const data = await BikePrice.find().sort({ make: 1, model: 1 });
    res.json({ success: true, data });
  } catch (err) {
    fail(res, err);
  }
};

exports.create = async (req, res) => {
  if (!canEdit(req, res)) return;
  try {
    res.status(201).json({ success: true, data: await BikePrice.create(pick(req.body)) });
  } catch (err) {
    fail(res, err);
  }
};

exports.update = async (req, res) => {
  if (!canEdit(req, res)) return;
  try {
    const data = await BikePrice.findByIdAndUpdate(req.params.id, pick(req.body), {
      new: true,
      runValidators: true,
    });
    if (!data) return res.status(404).json({ success: false });
    res.json({ success: true, data });
  } catch (err) {
    fail(res, err);
  }
};

exports.remove = async (req, res) => {
  if (!canEdit(req, res)) return;
  try {
    await BikePrice.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    fail(res, err);
  }
};
