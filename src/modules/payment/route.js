import express from "express";
import {
  getMyPayments,
  paymentCancelCallback,
  paymentFailCallback,
  paymentSuccessCallback,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyUser } from "../../middleware/roleMiddleware.js";

const router = express.Router();

// SSLCommerz server callbacks (public POST endpoints from SSLCommerz)
router.post("/success/:tranId", paymentSuccessCallback);
router.post("/fail/:tranId", paymentFailCallback);
router.post("/cancel/:tranId", paymentCancelCallback);

// Buyer payment history
router.get("/my", verifyToken, verifyUser, getMyPayments);

export default router;
