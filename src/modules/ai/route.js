import express from "express";
import {
  chatWithAssistant,
  cropTips,
  writeBatchDescription,
} from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import {
  attachCurrentUser,
  verifyOperator,
} from "../../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/assistant", verifyToken, attachCurrentUser, chatWithAssistant);
router.post("/crop-tips", verifyToken, attachCurrentUser, cropTips);
router.post("/describe-batch", verifyToken, verifyOperator, writeBatchDescription);

export default router;
