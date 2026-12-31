import express from "express";
import {
  addBatch,
  changeBatchStatus,
  editBatch,
  getBatches,
  getBatchOrders,
  getMyBatches,
  getSingleBatch,
  removeBatch,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import {
  verifyOperator,
  verifyVerifiedOperator,
} from "../../middleware/roleMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getBatches);

// Operator routes
router.get("/operator/mine", verifyToken, verifyOperator, getMyBatches);
router.post("/", verifyToken, verifyVerifiedOperator, addBatch);
router.patch("/:id", verifyToken, verifyVerifiedOperator, editBatch);
router.delete("/:id", verifyToken, verifyOperator, removeBatch);
router.patch("/:id/status", verifyToken, verifyOperator, changeBatchStatus);
router.get("/:id/orders", verifyToken, verifyOperator, getBatchOrders);

// Public single batch (placed after specific routes)
router.get("/:id", getSingleBatch);

export default router;
