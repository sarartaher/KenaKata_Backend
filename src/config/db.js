import mongoose from "mongoose";

const DATABASE_NAME = process.env.MONGODB_DB_NAME || "mpp";
let connectionPromise;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI, {
        dbName: DATABASE_NAME,
        serverSelectionTimeoutMS: 8000,
      })
      .then((conn) => {
        console.log("Successfully connected to MongoDB via Mongoose");
        return conn.connection;
      })
      .catch((error) => {
        connectionPromise = undefined;
        throw error;
      });
  }

  return connectionPromise;
}

export function getDB() {
  if (mongoose.connection.readyState !== 1) {
    throw new Error("Database is not connected. Call connectDB() first.");
  }
  return mongoose.connection.db;
}
