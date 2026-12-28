
import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/profileController.js";

const router = express.Router();

// Customer and manager profile access
router.use(
  verifyToken,
  authorizeRole("customer", "manager")
);

// Get logged-in user's profile
router.get("/me", getMyProfile);

// Update logged-in user's profile
router.patch("/me", updateMyProfile);

export default router;
