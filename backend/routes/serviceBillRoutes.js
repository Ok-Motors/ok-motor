const express = require("express");
const router = express.Router();
const serviceBillController = require("../controllers/serviceBillController");
const { protect, admin } = require("../middleware/auth");


router
  .route("/")
  .get(protect, serviceBillController.getServiceBills)
  .post(protect, serviceBillController.createServiceBill);

router
  .route("/preview")
  .post(protect, serviceBillController.previewServiceBillPDF);

router
  .route("/generate-pdf")
  .post(protect, serviceBillController.generatePDFBuffer);

router
  .route("/by-registration")
  .get(protect, serviceBillController.getServiceBillsByRegistration);

router
  .route("/:id/pdf")
  .get(protect, serviceBillController.generateServiceBillPDF);

router
  .route("/:id/download")
  .get(protect, serviceBillController.downloadServiceBillPDF);

router
  .route("/vehicle-details")
  .get(protect, serviceBillController.getVehicleDetails);

router
  .route("/:id")
  .get(protect, serviceBillController.getServiceBill)
  .put(protect, serviceBillController.updateServiceBill)
  .delete(protect, serviceBillController.deleteServiceBill);

module.exports = router;
