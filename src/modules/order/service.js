import crypto from "crypto";
import { Order } from "./model.js";
import { Batch } from "../batch/model.js";

function getServerBaseUrl(req) {
  if (process.env.SERVER_URL) {
    return process.env.SERVER_URL.replace(/\/+$/, "");
  }
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const host = req.headers["x-forwarded-host"] || req.get("host");
  return `${proto}://${host}`;
}

export async function createPreOrderAndInitPayment(payload, buyer, req) {
  const { batchId, buyerPhone, deliveryAddress, deliveryDistrict } = payload;
  const quantityKg = Number(payload.quantityKg);

  if (!batchId || !buyerPhone || !deliveryAddress || !deliveryDistrict) {
    const err = new Error("Phone, delivery district, and delivery address are required");
    err.statusCode = 400;
    throw err;
  }

  const batch = await Batch.findById(batchId).lean();
  if (!batch) {
    const err = new Error("Harvest batch not found");
    err.statusCode = 404;
    throw err;
  }

  if (batch.status !== "open") {
    const err = new Error("This batch is no longer open for pre-orders");
    err.statusCode = 400;
    throw err;
  }

  if (new Date(batch.harvestDate) <= new Date()) {
    const err = new Error("Pre-orders have closed because the harvest date has passed");
    err.statusCode = 400;
    throw err;
  }

  if (!Number.isInteger(quantityKg) || quantityKg < batch.minOrderKg) {
    const err = new Error(`Minimum order is ${batch.minOrderKg} kg (whole numbers only)`);
    err.statusCode = 400;
    throw err;
  }

  if (quantityKg > batch.availableKg) {
    const err = new Error(`Only ${batch.availableKg} kg left in this batch`);
    err.statusCode = 400;
    throw err;
  }

  // Always compute totalAmount on the server
  const totalAmount = quantityKg * batch.pricePerKg + batch.deliveryCharge;
  const tranId = `KH_${Date.now()}_${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  const order = await Order.create({
    batchId: batch._id,
    batchTitle: batch.title,
    cropName: batch.cropName,
    image: batch.image || "",
    harvestDate: batch.harvestDate,
    operatorEmail: batch.operatorEmail,
    farmName: batch.farmName,
    buyerName: buyer.name,
    buyerEmail: buyer.email.toLowerCase(),
    buyerPhone: String(buyerPhone).trim(),
    deliveryAddress: String(deliveryAddress).trim(),
    deliveryDistrict: String(deliveryDistrict).trim(),
    quantityKg,
    pricePerKg: batch.pricePerKg,
    deliveryCharge: batch.deliveryCharge,
    totalAmount,
    status: "pending",
    paymentStatus: "unpaid",
    tranId,
  });

  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePasswd = process.env.SSLCOMMERZ_STORE_PASSWD;

  if (!storeId || !storePasswd) {
    const err = new Error(
      "SSLCommerz sandbox credentials (SSLCOMMERZ_STORE_ID / SSLCOMMERZ_STORE_PASSWD) are not configured on the server"
    );
    err.statusCode = 500;
    throw err;
  }

  const serverUrl = getServerBaseUrl(req);
  const sslUrl =
    process.env.SSLCOMMERZ_IS_LIVE === "true"
      ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
      : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

  const formParams = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePasswd,
    total_amount: String(totalAmount),
    currency: "BDT",
    tran_id: tranId,
    success_url: `${serverUrl}/api/payments/success/${tranId}`,
    fail_url: `${serverUrl}/api/payments/fail/${tranId}`,
    cancel_url: `${serverUrl}/api/payments/cancel/${tranId}`,
    ipn_url: `${serverUrl}/api/payments/success/${tranId}`,
    shipping_method: "Courier",
    product_name: batch.title,
    product_category: batch.category,
    product_profile: "physical-goods",
    cus_name: buyer.name,
    cus_email: buyer.email,
    cus_add1: String(deliveryAddress).trim(),
    cus_city: String(deliveryDistrict).trim(),
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: String(buyerPhone).trim(),
    ship_name: buyer.name,
    ship_add1: String(deliveryAddress).trim(),
    ship_city: String(deliveryDistrict).trim(),
    ship_postcode: "1000",
    ship_country: "Bangladesh",
  });

  const sslRes = await fetch(sslUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formParams.toString(),
  });

  const sslData = await sslRes.json();

  if (!sslRes.ok || sslData?.status !== "SUCCESS" || !sslData?.GatewayPageURL) {
    await Order.findByIdAndUpdate(order._id, { $set: { status: "failed" } });
    const err = new Error(sslData?.failedreason || "Failed to initialize SSLCommerz payment");
    err.statusCode = 502;
    throw err;
  }

  return {
    gatewayUrl: sslData.GatewayPageURL,
    tranId,
    order,
  };
}

export async function listBuyerOrders(buyerEmail, statusFilter) {
  const query = { buyerEmail: buyerEmail.toLowerCase() };
  if (statusFilter && statusFilter !== "all") {
    query.status = statusFilter;
  }
  return Order.find(query).sort({ createdAt: -1 }).lean();
}

export async function getOrderByTranId(tranId, userEmail, userRole) {
  const order = await Order.findOne({ tranId }).lean();
  if (!order) return null;
  if (
    userRole !== "admin" &&
    order.buyerEmail !== userEmail.toLowerCase() &&
    order.operatorEmail !== userEmail.toLowerCase()
  ) {
    const err = new Error("You do not have access to this order");
    err.statusCode = 403;
    throw err;
  }
  return order;
}
