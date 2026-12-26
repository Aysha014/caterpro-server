
import express from "express";

import {
  getPackages,
  getPackageById,
  getMyPackages,
  getAllPackages,
  createPackage,
  updatePackage,
  deletePackage,
  updatePackageVisibility,
} from "../controllers/packageController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

const router = express.Router();

// Public routes
router.get("/", getPackages);
router.get("/:id", getPackageById);

// Manager routes
router.get(
  "/my-packages",
  verifyToken,
  authorizeRole("manager"),
  getMyPackages
);

router.post(
  "/",
  verifyToken,
  authorizeRole("manager"),
  createPackage
);

// Manager and admin routes
router.patch(
  "/:id",
  verifyToken,
  authorizeRole("manager", "admin"),
  updatePackage
);

router.delete(
  "/:id",
  verifyToken,
  authorizeRole("manager", "admin"),
  deletePackage
);

// Admin routes
router.get(
  "/admin/all",
  verifyToken,
  authorizeRole("admin"),
  getAllPackages
);

router.patch(
  "/:id/visibility",
  verifyToken,
  authorizeRole("admin"),
  updatePackageVisibility
);

export default router;
