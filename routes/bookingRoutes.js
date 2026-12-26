
import express from "express";

import {
  createBooking,
  getMyBookings,
  getManagerBookings,
  getAllBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
} from "../controllers/bookingController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

const router = express.Router();

// Customer routes
router.post(
  "/",
  verifyToken,
  authorizeRole("customer"),
  createBooking
);

router.get(
  "/my-bookings",
  verifyToken,
  authorizeRole("customer"),
  getMyBookings
);

router.patch(
  "/:id/cancel",
  verifyToken,
  authorizeRole("customer"),
  cancelBooking
);

// Manager routes
router.get(
  "/manager",
  verifyToken,
  authorizeRole("manager"),
  getManagerBookings
);

router.patch(
  "/:id/status",
  verifyToken,
  authorizeRole("manager"),
  updateBookingStatus
);

// Admin routes
router.get(
  "/admin/all",
  verifyToken,
  authorizeRole("admin"),
  getAllBookings
);

// Shared authenticated route
router.get(
  "/:id",
  verifyToken,
  authorizeRole("customer", "manager", "admin"),
  getBookingById
);

export default router;
