import { Batch } from "./model.js";
import { Crop } from "../crop/model.js";
import { Order } from "../order/model.js";

export async function listPublicBatches(params = {}) {
  const query = {};

  if (params.status && params.status !== "all") {
    query.status = params.status;
  } else if (!params.status) {
    query.status = "open";
  }

  if (params.availableOnly === "true") {
    query.availableKg = { $gt: 0 };
  }

  if (params.search && params.search.trim()) {
    const regex = new RegExp(params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [{ title: regex }, { cropName: regex }];
  }

  if (params.category && params.category !== "all") {
    query.category = params.category;
  }

  if (params.district && params.district !== "all") {
    query.district = params.district;
  }

  let sortBy = { createdAt: -1 };
  if (params.sort === "price-asc") sortBy = { pricePerKg: 1 };
  else if (params.sort === "price-desc") sortBy = { pricePerKg: -1 };
  else if (params.sort === "harvest-asc") sortBy = { harvestDate: 1 };

  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(params.limit) || 9));

  const [batches, total] = await Promise.all([
    Batch.find(query)
      .sort(sortBy)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Batch.countDocuments(query),
  ]);

  return {
    batches,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getBatchById(id) {
  return Batch.findById(id).lean();
}

export async function listOperatorBatches(operatorEmail) {
  return Batch.find({ operatorEmail: operatorEmail.toLowerCase() })
    .sort({ createdAt: -1 })
    .lean();
}

export async function createBatch(payload, operator) {
  const crop = await Crop.findById(payload.cropId).lean();
  if (!crop) {
    const err = new Error("Selected crop not found");
    err.statusCode = 404;
    throw err;
  }
  if (!crop.isActive) {
    const err = new Error("Inactive crops cannot be used for new batches");
    err.statusCode = 400;
    throw err;
  }

  const harvestDate = new Date(payload.harvestDate);
  if (Number.isNaN(harvestDate.getTime()) || harvestDate <= new Date()) {
    const err = new Error("Harvest date must be in the future");
    err.statusCode = 400;
    throw err;
  }

  const totalKg = Number(payload.totalKg);
  const pricePerKg = Number(payload.pricePerKg);
  const minOrderKg = Number(payload.minOrderKg);
  const deliveryCharge = Number(payload.deliveryCharge);

  if (
    !Number.isInteger(totalKg) ||
    totalKg <= 0 ||
    !Number.isInteger(minOrderKg) ||
    minOrderKg <= 0 ||
    minOrderKg > totalKg ||
    pricePerKg <= 0 ||
    deliveryCharge < 0
  ) {
    const err = new Error("Total kg, price, minimum order, and delivery charge must be valid positive numbers");
    err.statusCode = 400;
    throw err;
  }

  return Batch.create({
    cropId: crop._id,
    cropName: crop.name,
    category: crop.category,
    title: payload.title,
    description: payload.description,
    image: payload.image || crop.image || "",
    district: payload.district,
    harvestDate,
    totalKg,
    availableKg: totalKg,
    pricePerKg,
    minOrderKg,
    deliveryCharge,
    status: "open",
    operatorName: operator.name,
    operatorEmail: operator.email.toLowerCase(),
    farmName: operator.farmName || operator.name,
  });
}

export async function updateBatch(id, payload, operatorEmail) {
  const batch = await Batch.findById(id);
  if (!batch) {
    const err = new Error("Batch not found");
    err.statusCode = 404;
    throw err;
  }
  if (batch.operatorEmail !== operatorEmail.toLowerCase()) {
    const err = new Error("You do not own this batch");
    err.statusCode = 403;
    throw err;
  }
  if (batch.status !== "open") {
    const err = new Error("Only open batches can be edited");
    err.statusCode = 400;
    throw err;
  }

  const soldKg = batch.totalKg - batch.availableKg;

  if (payload.totalKg !== undefined) {
    const nextTotal = Number(payload.totalKg);
    if (!Number.isInteger(nextTotal) || nextTotal < soldKg || nextTotal <= 0) {
      const err = new Error(`Total kg cannot be lower than already sold (${soldKg} kg)`);
      err.statusCode = 400;
      throw err;
    }
    batch.totalKg = nextTotal;
    batch.availableKg = nextTotal - soldKg;
  }

  if (payload.title !== undefined) batch.title = payload.title;
  if (payload.description !== undefined) batch.description = payload.description;
  if (payload.image !== undefined) batch.image = payload.image;
  if (payload.district !== undefined) batch.district = payload.district;
  if (payload.harvestDate !== undefined) batch.harvestDate = new Date(payload.harvestDate);
  if (payload.pricePerKg !== undefined) batch.pricePerKg = Number(payload.pricePerKg);
  if (payload.minOrderKg !== undefined) batch.minOrderKg = Number(payload.minOrderKg);
  if (payload.deliveryCharge !== undefined) batch.deliveryCharge = Number(payload.deliveryCharge);

  await batch.save();
  return batch;
}

export async function deleteBatch(id, operatorEmail) {
  const batch = await Batch.findById(id);
  if (!batch) {
    const err = new Error("Batch not found");
    err.statusCode = 404;
    throw err;
  }
  if (batch.operatorEmail !== operatorEmail.toLowerCase()) {
    const err = new Error("You do not own this batch");
    err.statusCode = 403;
    throw err;
  }

  const confirmedCount = await Order.countDocuments({
    batchId: batch._id,
    status: { $in: ["confirmed", "dispatched", "delivered"] },
  });
  if (confirmedCount > 0) {
    const err = new Error("Cannot delete a batch that has confirmed orders");
    err.statusCode = 400;
    throw err;
  }

  await Batch.findByIdAndDelete(id);
  return true;
}

export async function updateBatchStatus(id, nextStatus, operatorEmail) {
  const batch = await Batch.findById(id);
  if (!batch) {
    const err = new Error("Batch not found");
    err.statusCode = 404;
    throw err;
  }
  if (batch.operatorEmail !== operatorEmail.toLowerCase()) {
    const err = new Error("You do not own this batch");
    err.statusCode = 403;
    throw err;
  }

  const allowedTransitions = {
    open: ["dispatched", "cancelled"],
    dispatched: ["delivered"],
    delivered: [],
    cancelled: [],
  };

  if (!allowedTransitions[batch.status]?.includes(nextStatus)) {
    const err = new Error(`Cannot change batch status from ${batch.status} to ${nextStatus}`);
    err.statusCode = 400;
    throw err;
  }

  batch.status = nextStatus;
  await batch.save();

  if (nextStatus === "dispatched") {
    await Order.updateMany(
      { batchId: batch._id, status: "confirmed" },
      { $set: { status: "dispatched" } }
    );
  } else if (nextStatus === "delivered") {
    await Order.updateMany(
      { batchId: batch._id, status: "dispatched" },
      { $set: { status: "delivered" } }
    );
  } else if (nextStatus === "cancelled") {
    await Order.updateMany(
      { batchId: batch._id, status: "confirmed" },
      { $set: { status: "cancelled", paymentStatus: "refund_pending" } }
    );
  }

  return batch;
}

export async function getBatchOrdersForOperator(batchId, operatorEmail) {
  const batch = await Batch.findById(batchId).lean();
  if (!batch) {
    const err = new Error("Batch not found");
    err.statusCode = 404;
    throw err;
  }
  if (batch.operatorEmail !== operatorEmail.toLowerCase()) {
    const err = new Error("You do not own this batch");
    err.statusCode = 403;
    throw err;
  }

  const orders = await Order.find({ batchId: batch._id })
    .sort({ createdAt: -1 })
    .lean();

  const paidOrders = orders.filter((o) =>
    ["confirmed", "dispatched", "delivered"].includes(o.status)
  );
  const totalKgSold = paidOrders.reduce((sum, o) => sum + o.quantityKg, 0);
  const revenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  return {
    batch,
    orders,
    summary: {
      totalOrders: orders.length,
      confirmedOrders: paidOrders.length,
      totalKgSold,
      kgLeft: batch.availableKg,
      revenue,
    },
  };
}
