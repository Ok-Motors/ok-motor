const express = require("express");
const router = express.Router();
const { protect, admin } = require("../middleware/auth");
const { valuationLimiter } = require("../middleware/rateLimit");
const c = require("../controllers/valuationController");

router.post("/", valuationLimiter, c.valuate);
router.get("/states", c.listStates);

router.use(protect, admin); // everything below is admin only
router.route("/config").get(c.readConfig).put(c.updateConfig);
router.put("/states", c.saveState);
router.delete("/states/:id", c.removeState);
router.get("/requests", c.listRequests);
router.put("/requests/:id/sale", c.recordSale);
router.get("/missing-prices", c.missingPrices);
router.post("/prices", c.addPrice);

module.exports = router;
