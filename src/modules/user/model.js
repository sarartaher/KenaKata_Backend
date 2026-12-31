import mongoose from "mongoose";

// Maps directly to BetterAuth's "user" collection with additionalFields
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    image: { type: String, default: "" },
    role: {
      type: String,
      enum: ["user", "operator", "admin"],
      default: "user",
    },
    phone: { type: String, default: "" },
    district: { type: String, default: "" },
    address: { type: String, default: "" },
    farmName: { type: String, default: "" },
    isVerified: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "user", strict: false }
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);
