import mongoose from "mongoose";
import { createCrop, deleteCrop, listCrops, updateCrop } from "./service.js";

export async function getCrops(req, res) {
  try {
    const activeOnly = req.query.active === "true";
    const crops = await listCrops({ activeOnly });
    res.status(200).json(crops);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch crops", error: error.message });
  }
}

export async function addCrop(req, res) {
  try {
    const { name, category, season } = req.body || {};
    if (!name || !category || !season) {
      return res.status(400).json({ message: "Name, category, and season are required" });
    }
    const crop = await createCrop(req.body);
    res.status(201).json({ message: "Crop created", crop });
  } catch (error) {
    const status = error.code === 11000 ? 409 : 400;
    const message = error.code === 11000 ? "Crop name already exists" : error.message;
    res.status(status).json({ message });
  }
}

export async function editCrop(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid crop ID" });
    }
    const crop = await updateCrop(id, req.body || {});
    if (!crop) {
      return res.status(404).json({ message: "Crop not found" });
    }
    res.status(200).json({ message: "Crop updated", crop });
  } catch (error) {
    res.status(400).json({ message: error.message || "Failed to update crop" });
  }
}

export async function removeCrop(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid crop ID" });
    }
    const deleted = await deleteCrop(id);
    if (!deleted) {
      return res.status(404).json({ message: "Crop not found" });
    }
    res.status(200).json({ message: "Crop deleted" });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message || "Failed to delete crop" });
  }
}
