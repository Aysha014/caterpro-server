
import express from "express";
import { getAdminOverview } from "../controllers/adminController.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

const router = express.Router();

router.get(
  "/overview",
  verifyToken,
  authorizeRole("admin"),
  getAdminOverview
);

export default router;
