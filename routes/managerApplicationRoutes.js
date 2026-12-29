
import express from "express";
import { ObjectId } from "mongodb";
import { db } from "../config/mongoClient.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { authorizeRole } from "../middleware/authorizeRole.js";

const router = express.Router();

function userFilter(userId) {
    return {
        $or: [
            ...(ObjectId.isValid(userId)
                ? [{ _id: new ObjectId(userId) }]
                : []),
            { id: userId },
        ],
    };
}

// Submit a manager application
router.post(
    "/",
    verifyToken,
    authorizeRole("customer"),
    async (req, res) => {
        try {
            const users = db.collection("users");

            const user = await users.findOne(userFilter(req.user.id));

            if (!user || user.role !== "customer") {
                return res.status(403).json({
                    success: false,
                    message: "Only customer accounts can apply.",
                });
            }

            if (user.managerApplicationStatus === "pending") {
                return res.status(409).json({
                    success: false,
                    message: "Your manager application is already pending.",
                });
            }

            if (user.managerApplicationStatus === "approved") {
                return res.status(409).json({
                    success: false,
                    message: "Your manager application is already approved.",
                });
            }

            await users.updateOne(
                userFilter(req.user.id),
                {
                    $set: {
                        managerApplicationStatus: "pending",
                        managerApplicationSubmittedAt: new Date(),
                    },
                }
            );

            return res.status(201).json({
                success: true,
                message: "Manager application submitted. Await admin approval.",
                status: "pending",
            });
        } catch (error) {
            console.error("Manager application error:", error);

            return res.status(500).json({
                success: false,
                message: "Could not submit manager application.",
            });
        }
    }
);

// Get current user's manager application status
router.get(
    "/status",
    verifyToken,
    async (req, res) => {
        try {
            const user = await db.collection("users").findOne(
                userFilter(req.user.id),
                {
                    projection: {
                        role: 1,
                        managerApplicationStatus: 1,
                    },
                }
            );

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found.",
                });
            }

            return res.status(200).json({
                success: true,
                role: user.role,
                status: user.managerApplicationStatus || "not_applied",
            });
        } catch (error) {
            console.error("Application status error:", error);

            return res.status(500).json({
                success: false,
                message: "Could not retrieve application status.",
            });
        }
    }
);

// Admin: Get pending manager applications
router.get(
    "/admin",
    verifyToken,
    authorizeRole("admin"),
    async (req, res) => {
        try {
            const applications = await db.collection("users")
                .find(
                    {
                        role: "customer",
                        managerApplicationStatus: "pending",
                    },
                    {
                        projection: {
                            name: 1,
                            email: 1,
                            phone: 1,
                            role: 1,
                            managerApplicationStatus: 1,
                            managerApplicationSubmittedAt: 1,
                            createdAt: 1,
                        },
                    }
                )
                .sort({ managerApplicationSubmittedAt: -1 })
                .toArray();

            return res.status(200).json({
                success: true,
                count: applications.length,
                data: applications,
            });
        } catch (error) {
            console.error("Get manager applications error:", error);

            return res.status(500).json({
                success: false,
                message: "Could not retrieve manager applications.",
            });
        }
    }
);

// Admin: Approve or reject a manager application
router.patch(
    "/admin/:userId",
    verifyToken,
    authorizeRole("admin"),
    async (req, res) => {
        try {
            const { userId } = req.params;
            const { status } = req.body;

            if (!["approved", "rejected"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Status must be approved or rejected.",
                });
            }

            const users = db.collection("users");

            const update = status === "approved"
                ? {
                    role: "manager",
                    managerApplicationStatus: "approved",
                    isActive: true,
                }
                : {
                    role: "customer",
                    managerApplicationStatus: "rejected",
                };

            const result = await users.updateOne(
                {
                    ...userFilter(userId),
                    role: "customer",
                    managerApplicationStatus: "pending",
                },
                {
                    $set: update,
                }
            );

            if (result.matchedCount === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Pending manager application not found.",
                });
            }

            return res.status(200).json({
                success: true,
                message: status === "approved"
                    ? "Manager application approved."
                    : "Manager application rejected.",
                status,
            });
        } catch (error) {
            console.error("Update manager application error:", error);

            return res.status(500).json({
                success: false,
                message: "Could not update manager application.",
            });
        }
    }
);

export default router;
