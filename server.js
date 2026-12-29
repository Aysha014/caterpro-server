
import "dotenv/config";

import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

import categoryRoutes from "./routes/categoryRoutes.js";
import packageRoutes from "./routes/packageRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import managerApplicationRoutes from "./routes/managerApplicationRoutes.js";

import connectDB from "./config/db.js";
import { connectAuthDB } from "./config/mongoClient.js";
import { auth } from "./config/auth.js";

const app = express();
const PORT = process.env.PORT || 8000;

const allowedOrigins = [
  "http://localhost:3000",
  "https://caterpro-client-beige.vercel.app",
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// Better Auth must be mounted before express.json()
app.all("/api/auth/*splat", toNodeHandler(auth));

// Parse JSON for the remaining API routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API routes
app.use("/api/categories", categoryRoutes);
app.use("/api/packages", packageRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/manager-applications", managerApplicationRoutes);

// Root route
app.get("/", (req, res) => {
  res.send("CaterPro API is running!");
});

// Health route
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "CaterPro server is healthy",
    database: "connected",
    authentication: "configured",
  });
});

// Start server
const startServer = async () => {
  try {
    await connectDB();
    await connectAuthDB();

    app.listen(PORT, () => {
      console.log(`CaterPro server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
