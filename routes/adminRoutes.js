
import express from "express";
import {
    getAdminOverview,
    getAllManagers,
    authorizeManager,
    updateManagerStatus,
    getManagerPackages,
    getManagerBookings,
    getAllCustomers,
    updateCustomerStatus,
} from "../controllers/adminController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

const router = express.Router();

// Admin dashboard overview
router.get(
    "/overview",
    verifyToken,
    authorizeRole("admin"),
    getAdminOverview
);

// Get all customers
router.get(
    "/customers",
    verifyToken,
    authorizeRole("admin"),
    getAllCustomers
);

// Activate or deactivate a customer
router.patch(
    "/customers/:userId/status",
    verifyToken,
    authorizeRole("admin"),
    updateCustomerStatus
);

// Get all catering managers
router.get(
    "/managers",
    verifyToken,
    authorizeRole("admin"),
    getAllManagers
);

// Authorize a customer as a catering manager
router.patch(
    "/managers/authorize",
    verifyToken,
    authorizeRole("admin"),
    authorizeManager
);

// Activate or deactivate a manager
router.patch(
    "/managers/:userId/status",
    verifyToken,
    authorizeRole("admin"),
    updateManagerStatus
);

// Get packages of a specific manager
router.get(
    "/managers/:userId/packages",
    verifyToken,
    authorizeRole("admin"),
    getManagerPackages
);

// Get bookings of a specific manager
router.get(
    "/managers/:userId/bookings",
    verifyToken,
    authorizeRole("admin"),
    getManagerBookings
);

export default router;
