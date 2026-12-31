import express from "express";
import {
  getMyOrders,
  getOrderByTransaction,
  placeOrder,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { attachCurrentUser, verifyUser } from "../../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/", verifyToken, verifyUser, placeOrder);
router.get("/my", verifyToken, verifyUser, getMyOrders);
router.get("/by-tran/:tranId", verifyToken, attachCurrentUser, getOrderByTransaction);

export default router;
