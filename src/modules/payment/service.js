import { Order } from "../order/model.js";
import { Batch } from "../batch/model.js";
import { Payment } from "./model.js";

function getClientUrl() {
  return (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");
}

async function validateWithSSLCommerz(valId) {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePasswd = process.env.SSLCOMMERZ_STORE_PASSWD;
  const validatorBase =
    process.env.SSLCOMMERZ_IS_LIVE === "true"
      ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php"
      : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";

  const url = `${validatorBase}?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(storeId)}&store_passwd=${encodeURIComponent(storePasswd)}&format=json`;
  const res = await fetch(url);
  return res.json();
}

export async function handlePaymentSuccess(tranId, body = {}) {
  const clientUrl = getClientUrl();
  const order = await Order.findOne({ tranId });
  if (!order) {
    return `${clientUrl}/payment/fail?tranId=${encodeURIComponent(tranId)}`;
  }

  // Idempotent guard if IPN + success redirect both arrive
  if (order.paymentStatus === "paid" || order.paymentStatus === "refund_pending") {
    const oversoldParam = order.paymentStatus === "refund_pending" ? "&oversold=true" : "";
    return `${clientUrl}/payment/success?tranId=${encodeURIComponent(tranId)}${oversoldParam}`;
  }

  const valId = body.val_id || "";
  if (!valId) {
    order.status = "failed";
    await order.save();
    return `${clientUrl}/payment/fail?tranId=${encodeURIComponent(tranId)}&batchId=${order.batchId}`;
  }

  const validation = await validateWithSSLCommerz(valId);
  const validStatus = ["VALID", "VALIDATED"].includes(validation?.status);
  const amountMatches =
    Math.abs(Number(validation?.amount) - Number(order.totalAmount)) < 0.5;
  const tranMatches = validation?.tran_id === order.tranId;

  if (!validStatus || !amountMatches || !tranMatches) {
    order.status = "failed";
    await order.save();
    await Payment.create({
      orderId: order._id,
      batchId: order.batchId,
      tranId: order.tranId,
      valId,
      amount: order.totalAmount,
      currency: "BDT",
      status: "FAILED",
      cardType: validation?.card_type || body.card_type || "",
      buyerEmail: order.buyerEmail,
      operatorEmail: order.operatorEmail,
      cropName: order.cropName,
    });
    return `${clientUrl}/payment/fail?tranId=${encodeURIComponent(tranId)}&batchId=${order.batchId}`;
  }

  // Save VALID payment record
  await Payment.create({
    orderId: order._id,
    batchId: order.batchId,
    tranId: order.tranId,
    valId,
    amount: order.totalAmount,
    currency: "BDT",
    status: "VALID",
    cardType: validation?.card_type || body.card_type || "SSLCommerz",
    buyerEmail: order.buyerEmail,
    operatorEmail: order.operatorEmail,
    cropName: order.cropName,
  });

  // Challenge 4: Atomic conditional update to prevent overselling
  const updatedBatch = await Batch.findOneAndUpdate(
    {
      _id: order.batchId,
      status: "open",
      availableKg: { $gte: order.quantityKg },
    },
    { $inc: { availableKg: -order.quantityKg } },
    { new: true }
  );

  if (!updatedBatch) {
    order.status = "cancelled";
    order.paymentStatus = "refund_pending";
    await order.save();
    return `${clientUrl}/payment/success?tranId=${encodeURIComponent(tranId)}&oversold=true`;
  }

  order.status = "confirmed";
  order.paymentStatus = "paid";
  await order.save();

  return `${clientUrl}/payment/success?tranId=${encodeURIComponent(tranId)}`;
}

export async function handlePaymentFailOrCancel(tranId, statusType, body = {}) {
  const clientUrl = getClientUrl();
  const order = await Order.findOne({ tranId });
  if (!order) {
    const page = statusType === "CANCELLED" ? "cancel" : "fail";
    return `${clientUrl}/payment/${page}?tranId=${encodeURIComponent(tranId)}`;
  }

  if (order.status === "pending") {
    order.status = "failed";
    await order.save();

    await Payment.create({
      orderId: order._id,
      batchId: order.batchId,
      tranId: order.tranId,
      valId: body.val_id || "",
      amount: order.totalAmount,
      currency: "BDT",
      status: statusType,
      cardType: body.card_type || "",
      buyerEmail: order.buyerEmail,
      operatorEmail: order.operatorEmail,
      cropName: order.cropName,
    });
  }

  const page = statusType === "CANCELLED" ? "cancel" : "fail";
  return `${clientUrl}/payment/${page}?tranId=${encodeURIComponent(tranId)}&batchId=${order.batchId}`;
}

export async function listBuyerPayments(buyerEmail) {
  return Payment.find({ buyerEmail: buyerEmail.toLowerCase() })
    .sort({ createdAt: -1 })
    .lean();
}
