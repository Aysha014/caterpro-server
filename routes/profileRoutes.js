
import express from "express";
import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

import {
  getMyProfile,
  updateMyProfile,
} from "../controllers/profileController.js";

const router = express.Router();

// All profile routes require customer authentication
router.use(verifyToken, authorizeRole("customer"));

// Get logged-in customer's profile
router.get("/me", getMyProfile);

// Update logged-in customer's profile
router.patch("/me", updateMyProfile);

export default router;
