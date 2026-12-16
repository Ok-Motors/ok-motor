const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/auth");
const c = require("../controllers/bikePriceController");

router.route("/").get(c.list).post(protect, c.create);
router.route("/:id").put(protect, admin, c.update).delete(protect, admin, c.remove); // staff can only add

module.exports = router;
