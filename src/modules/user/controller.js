import mongoose from "mongoose";
import {
  getAdminStats,
  getBuyerStats,
  getOperatorStats,
  listAdminBatches,
  listAdminPayments,
  listAllUsers,
  toggleVerifyOperator,
  updateProfile,
} from "./service.js";

export async function getMe(req, res) {
  res.status(200).json(req.dbUser);
}

export async function editProfile(req, res) {
  try {
    const user = await updateProfile(req.dbUser.email, req.body || {});
    res.status(200).json({ message: "Profile updated", user });
  } catch (error) {
    res.status(400).json({ message: error.message || "Failed to update profile" });
  }
}

export async function buyerStats(req, res) {
  try {
    const stats = await getBuyerStats(req.dbUser.email);
    res.status(200).json(stats);
  } catch (error) {
    res.status(500).json({ message: "Failed to load buyer stats", error: error.message });
  }
}

export async function operatorStats(req, res) {
  try {
    const stats = await getOperatorStats(req.dbUser.email);
    res.status(200).json(stats);
  } catch (error) {
    res.status(500).json({ message: "Failed to load operator stats", error: error.message });
  }
}

export async function adminUsers(req, res) {
  try {
    const users = await listAllUsers(req.query.role);
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users", error: error.message });
  }
}

export async function verifyOperatorAccount(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }
    const isVerified = req.body?.isVerified !== undefined ? Boolean(req.body.isVerified) : true;
    const user = await toggleVerifyOperator(id, isVerified);
    if (!user) {
      return res.status(404).json({ message: "Operator not found" });
    }
    res.status(200).json({
      message: isVerified ? "Operator verified" : "Operator unverified",
      user,
    });
  } catch (error) {
    res.status(400).json({ message: error.message || "Failed to update verification" });
  }
}

export async function adminBatches(req, res) {
  try {
    const batches = await listAdminBatches(req.query.status);
    res.status(200).json(batches);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch batches", error: error.message });
  }
}

export async function adminPayments(req, res) {
  try {
    const data = await listAdminPayments(req.query.status);
    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch payments", error: error.message });
  }
}

export async function adminStats(req, res) {
  try {
    const stats = await getAdminStats();
    res.status(200).json(stats);
  } catch (error) {
    res.status(500).json({ message: "Failed to load admin analytics", error: error.message });
  }
}
