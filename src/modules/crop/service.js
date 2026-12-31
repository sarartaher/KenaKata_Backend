import { Crop } from "./model.js";
import { Batch } from "../batch/model.js";

export async function listCrops({ activeOnly = false } = {}) {
  const query = activeOnly ? { isActive: true } : {};
  return Crop.find(query).sort({ createdAt: -1 }).lean();
}

export async function createCrop(payload) {
  return Crop.create({
    name: payload.name,
    category: payload.category,
    image: payload.image || "",
    season: payload.season,
    description: payload.description || "",
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
  });
}

export async function updateCrop(id, payload) {
  const updates = {};
  if (payload.name !== undefined) updates.name = payload.name;
  if (payload.category !== undefined) updates.category = payload.category;
  if (payload.image !== undefined) updates.image = payload.image;
  if (payload.season !== undefined) updates.season = payload.season;
  if (payload.description !== undefined) updates.description = payload.description;
  if (payload.isActive !== undefined) updates.isActive = Boolean(payload.isActive);

  return Crop.findByIdAndUpdate(id, { $set: updates }, { new: true, runValidators: true });
}

export async function deleteCrop(id) {
  const usedCount = await Batch.countDocuments({ cropId: id });
  if (usedCount > 0) {
    const err = new Error("This crop is used by existing batches. Deactivate it instead.");
    err.statusCode = 400;
    throw err;
  }
  return Crop.findByIdAndDelete(id);
}
