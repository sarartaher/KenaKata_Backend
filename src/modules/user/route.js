import express from "express";
import {
  adminBatches,
  adminPayments,
  adminStats,
  adminUsers,
  buyerStats,
  editProfile,
  getMe,
  operatorStats,
  verifyOperatorAccount,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import {
  attachCurrentUser,
  verifyAdmin,
  verifyOperator,
  verifyUser,
} from "../../middleware/roleMiddleware.js";

const router = express.Router();

// Current user profile
router.get("/profile", verifyToken, attachCurrentUser, getMe);
router.patch("/profile", verifyToken, attachCurrentUser, editProfile);

// Role stats
router.get("/user/stats", verifyToken, verifyUser, buyerStats);
router.get("/operator/stats", verifyToken, verifyOperator, operatorStats);

// Admin routes
router.get("/admin/users", verifyToken, verifyAdmin, adminUsers);
router.patch("/admin/users/:id/verify", verifyToken, verifyAdmin, verifyOperatorAccount);
router.get("/admin/batches", verifyToken, verifyAdmin, adminBatches);
router.get("/admin/payments", verifyToken, verifyAdmin, adminPayments);
router.get("/admin/stats", verifyToken, verifyAdmin, adminStats);

export default router;
