import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
  tranId: { type: String, required: true },
  valId: { type: String, default: "" },
  amount: { type: Number, required: true },
  currency: { type: String, default: "BDT" },
  status: {
    type: String,
    enum: ["VALID", "FAILED", "CANCELLED"],
    required: true,
  },
  cardType: { type: String, default: "" },
  buyerEmail: { type: String, required: true, lowercase: true },
  operatorEmail: { type: String, required: true, lowercase: true },
  cropName: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
