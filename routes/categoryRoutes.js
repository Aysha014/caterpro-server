
import express from "express";

import {
  getCategories,
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";

import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

const router = express.Router();

// Public: Get all active categories
router.get("/", getCategories);
// Admin only: Get all categories, including inactive ones
router.get(
  "/admin/all",
  verifyToken,
  authorizeRole("admin"),
  getAllCategories
);

// Admin only: Create category
router.post("/", verifyToken, authorizeRole("admin"), createCategory);

// Admin only: Update category
router.patch("/:id", verifyToken, authorizeRole("admin"), updateCategory);

// Admin only: Deactivate category
router.delete("/:id", verifyToken, authorizeRole("admin"), deleteCategory);

export default router;
