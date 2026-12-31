import { User } from "./model.js";
import { Batch } from "../batch/model.js";
import { Order } from "../order/model.js";
import { Payment } from "../payment/model.js";

export async function updateProfile(email, payload) {
  const updates = {};
  if (payload.name !== undefined) updates.name = String(payload.name).trim();
  if (payload.image !== undefined) updates.image = String(payload.image).trim();
  if (payload.phone !== undefined) updates.phone = String(payload.phone).trim();
  if (payload.district !== undefined) updates.district = String(payload.district).trim();
  if (payload.address !== undefined) updates.address = String(payload.address).trim();
  if (payload.farmName !== undefined) updates.farmName = String(payload.farmName).trim();

  return User.findOneAndUpdate(
    { email: email.toLowerCase() },
    { $set: updates },
    { new: true }
  ).lean();
}

export async function getOperatorStats(operatorEmail) {
  const email = operatorEmail.toLowerCase();

  const [batchAgg, paymentAgg] = await Promise.all([
    Batch.aggregate([
      { $match: { operatorEmail: email } },
      {
        $group: {
          _id: null,
          totalBatches: { $sum: 1 },
          openBatches: {
            $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] },
          },
          totalKgSold: {
            $sum: { $subtract: ["$totalKg", "$availableKg"] },
          },
        },
      },
    ]),
    Payment.aggregate([
      { $match: { operatorEmail: email, status: "VALID" } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$amount" },
        },
      },
    ]),
  ]);

  const b = batchAgg[0] || { totalBatches: 0, openBatches: 0, totalKgSold: 0 };
  const p = paymentAgg[0] || { totalRevenue: 0 };

  return {
    totalBatches: b.totalBatches,
    openBatches: b.openBatches,
    totalKgSold: b.totalKgSold,
    totalRevenue: p.totalRevenue,
  };
}

export async function getBuyerStats(buyerEmail) {
  const email = buyerEmail.toLowerCase();

  const [orderAgg] = await Order.aggregate([
    { $match: { buyerEmail: email } },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        activeOrders: {
          $sum: {
            $cond: [{ $in: ["$status", ["confirmed", "dispatched"]] }, 1, 0],
          },
        },
        totalKgPurchased: {
          $sum: {
            $cond: [
              { $in: ["$status", ["confirmed", "dispatched", "delivered"]] },
              "$quantityKg",
              0,
            ],
          },
        },
        totalSpent: {
          $sum: {
            $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0],
          },
        },
      },
    },
  ]);

  return (
    orderAgg || {
      totalOrders: 0,
      activeOrders: 0,
      totalKgPurchased: 0,
      totalSpent: 0,
    }
  );
}

export async function listAllUsers(roleFilter) {
  const query = {};
  if (roleFilter && roleFilter !== "all") {
    query.role = roleFilter;
  }
  return User.find(query).sort({ createdAt: -1 }).lean();
}

export async function toggleVerifyOperator(userId, isVerified) {
  return User.findOneAndUpdate(
    { _id: userId, role: "operator" },
    { $set: { isVerified: Boolean(isVerified) } },
    { new: true }
  ).lean();
}

export async function listAdminBatches(statusFilter) {
  const query = {};
  if (statusFilter && statusFilter !== "all") {
    query.status = statusFilter;
  }
  return Batch.find(query).sort({ createdAt: -1 }).lean();
}

export async function listAdminPayments(statusFilter) {
  const query = {};
  if (statusFilter && statusFilter !== "all") {
    query.status = statusFilter;
  }
  const [payments, revenueAgg] = await Promise.all([
    Payment.find(query).sort({ createdAt: -1 }).lean(),
    Payment.aggregate([
      { $match: { status: "VALID" } },
      { $group: { _id: null, totalValidRevenue: { $sum: "$amount" } } },
    ]),
  ]);

  return {
    payments,
    totalValidRevenue: revenueAgg[0]?.totalValidRevenue || 0,
  };
}

export async function getAdminStats() {
  const [userAgg, totalBatches, revenueAgg, revenueByCrop] = await Promise.all([
    User.aggregate([
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          totalOperators: {
            $sum: { $cond: [{ $eq: ["$role", "operator"] }, 1, 0] },
          },
          pendingOperators: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$role", "operator"] },
                    { $ne: ["$isVerified", true] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Batch.countDocuments(),
    Payment.aggregate([
      { $match: { status: "VALID" } },
      { $group: { _id: null, totalRevenue: { $sum: "$amount" } } },
    ]),
    Payment.aggregate([
      { $match: { status: "VALID" } },
      {
        $group: {
          _id: "$cropName",
          revenue: { $sum: "$amount" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 8 },
      { $project: { _id: 0, crop: "$_id", revenue: 1, orders: 1 } },
    ]),
  ]);

  const u = userAgg[0] || { totalUsers: 0, totalOperators: 0, pendingOperators: 0 };

  return {
    totalUsers: u.totalUsers,
    totalOperators: u.totalOperators,
    pendingOperators: u.pendingOperators,
    totalBatches,
    totalRevenue: revenueAgg[0]?.totalRevenue || 0,
    revenueByCrop,
  };
}
