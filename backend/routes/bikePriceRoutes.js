const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const c = require("../controllers/bikePriceController");

router.route("/").get(c.list).post(protect, c.create);
router.route("/:id").put(protect, c.update).delete(protect, c.remove);

module.exports = router;
