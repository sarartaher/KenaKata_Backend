import express from "express";
import cors from "cors";
import { databaseMiddleware } from "./middleware/databaseMiddleware.js";
import cropRoutes from "./modules/crop/route.js";
import batchRoutes from "./modules/batch/route.js";
import orderRoutes from "./modules/order/route.js";
import paymentRoutes from "./modules/payment/route.js";
import aiRoutes from "./modules/ai/route.js";
import userRoutes from "./modules/user/route.js";

const app = express();

const allowedOrigins = [
  "http://localhost:3000",
  "https://kenakata-seven.vercel.app",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith(".vercel.app")) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true,
  })
);

app.use(express.json());
// Required for SSLCommerz form-urlencoded POST callbacks
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.json({
    name: "KrishiHaat API",
    status: "running",
    message: "Farm-to-Home Harvest Pre-Order Server",
  });
});

// Ensure MongoDB connection is ready before module routes run
app.use(databaseMiddleware);

app.use("/api/crops", cropRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api", userRoutes);

export default app;
