import mongoose from "mongoose";
import {
  createBatch,
  deleteBatch,
  getBatchById,
  getBatchOrdersForOperator,
  listOperatorBatches,
  listPublicBatches,
  updateBatch,
  updateBatchStatus,
} from "./service.js";

export async function getBatches(req, res) {
  try {
    const result = await listPublicBatches(req.query);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch batches", error: error.message });
  }
}

export async function getSingleBatch(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid batch ID" });
    }
    const batch = await getBatchById(id);
    if (!batch) {
      return res.status(404).json({ message: "Batch not found" });
    }
    res.status(200).json(batch);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch batch", error: error.message });
  }
}

export async function getMyBatches(req, res) {
  try {
    const batches = await listOperatorBatches(req.dbUser.email);
    res.status(200).json(batches);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch your batches", error: error.message });
  }
}

export async function addBatch(req, res) {
  try {
    const batch = await createBatch(req.body || {}, req.dbUser);
    res.status(201).json({ message: "Harvest batch created", batch });
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
}

export async function editBatch(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid batch ID" });
    }
    const batch = await updateBatch(id, req.body || {}, req.dbUser.email);
    res.status(200).json({ message: "Batch updated", batch });
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
}

export async function removeBatch(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid batch ID" });
    }
    await deleteBatch(id, req.dbUser.email);
    res.status(200).json({ message: "Batch deleted" });
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
}

export async function changeBatchStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid batch ID" });
    }
    const batch = await updateBatchStatus(id, status, req.dbUser.email);
    res.status(200).json({ message: `Batch marked as ${status}`, batch });
  } catch (error) {
    res.status(error.statusCode || 400).json({ message: error.message });
  }
}

export async function getBatchOrders(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid batch ID" });
    }
    const data = await getBatchOrdersForOperator(id, req.dbUser.email);
    res.status(200).json(data);
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
}
