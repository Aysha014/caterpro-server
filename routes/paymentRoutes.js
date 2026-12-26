
import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

import {
  initiatePayment,
  paymentSuccess,
  paymentFail,
  paymentCancel,
  paymentIPN,
  getMyPayments,
  getManagerPayments,
  getAllPayments,
} from "../controllers/paymentController.js";

const router = express.Router();

// Public SSLCommerz callbacks
router.post("/success", paymentSuccess);
router.post("/fail", paymentFail);
router.post("/cancel", paymentCancel);
router.post("/ipn", paymentIPN);

// Authenticated payment operations
router.post("/initiate", verifyToken, authorizeRole("customer"), initiatePayment);

router.get("/my-payments", verifyToken, authorizeRole("customer"), getMyPayments);

router.get("/manager", verifyToken, authorizeRole("manager"), getManagerPayments);

router.get("/admin/all", verifyToken, authorizeRole("admin"), getAllPayments);

export default router;
