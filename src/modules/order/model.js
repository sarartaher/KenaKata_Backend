import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
  batchTitle: { type: String, required: true },
  cropName: { type: String, required: true },
  image: { type: String, default: "" },
  harvestDate: { type: Date, required: true },
  operatorEmail: { type: String, required: true, lowercase: true },
  farmName: { type: String, required: true },
  buyerName: { type: String, required: true },
  buyerEmail: { type: String, required: true, lowercase: true },
  buyerPhone: { type: String, required: true },
  deliveryAddress: { type: String, required: true },
  deliveryDistrict: { type: String, required: true },
  quantityKg: { type: Number, required: true, min: 1 },
  pricePerKg: { type: Number, required: true, min: 1 },
  deliveryCharge: { type: Number, required: true, min: 0 },
  totalAmount: { type: Number, required: true, min: 1 },
  status: {
    type: String,
    enum: ["pending", "confirmed", "dispatched", "delivered", "failed", "cancelled"],
    default: "pending",
  },
  paymentStatus: {
    type: String,
    enum: ["unpaid", "paid", "refund_pending"],
    default: "unpaid",
  },
  tranId: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now },
});

export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
