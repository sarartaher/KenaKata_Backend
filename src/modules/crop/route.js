import express from "express";
import { addCrop, editCrop, getCrops, removeCrop } from "./controller.js";
import { verifyToken } from "../../middleware/verifyToken.js";
import { verifyAdmin } from "../../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/", getCrops);
router.post("/", verifyToken, verifyAdmin, addCrop);
router.patch("/:id", verifyToken, verifyAdmin, editCrop);
router.delete("/:id", verifyToken, verifyAdmin, removeCrop);

export default router;
