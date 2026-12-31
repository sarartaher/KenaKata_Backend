import mongoose from "mongoose";

const batchSchema = new mongoose.Schema({
  cropId: { type: mongoose.Schema.Types.ObjectId, ref: "Crop", required: true },
  cropName: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  image: { type: String, default: "" },
  district: { type: String, required: true, trim: true },
  harvestDate: { type: Date, required: true },
  totalKg: { type: Number, required: true, min: 1 },
  availableKg: { type: Number, required: true, min: 0 },
  pricePerKg: { type: Number, required: true, min: 1 },
  minOrderKg: { type: Number, required: true, min: 1 },
  deliveryCharge: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ["open", "dispatched", "delivered", "cancelled"],
    default: "open",
  },
  operatorName: { type: String, required: true, trim: true },
  operatorEmail: { type: String, required: true, lowercase: true, trim: true },
  farmName: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now },
});

export const Batch = mongoose.models.Batch || mongoose.model("Batch", batchSchema);
