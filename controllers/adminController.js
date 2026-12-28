
import { db } from "../config/mongoClient.js";
import Package from "../models/Package.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";

// Admin: Get platform overview statistics
export const getAdminOverview = async (req, res) => {
  try {
    const usersCollection = db.collection("users");

    const [
      totalCustomers,
      totalManagers,
      totalPackages,
      totalBookings,
      totalCompletedEvents,
      revenueResult,
    ] = await Promise.all([
      usersCollection.countDocuments({ role: "customer" }),
      usersCollection.countDocuments({ role: "manager" }),
      Package.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ status: "Completed" }),
      Payment.aggregate([
        { $match: { status: "Paid" } },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const totalRevenueReceived = revenueResult[0]?.total || 0;

    return res.status(200).json({
      success: true,
      data: {
        totalCustomers,
        totalManagers,
        totalPackages,
        totalBookings,
        totalCompletedEvents,
        totalRevenueReceived,
      },
    });
  } catch (error) {
    console.error("Get admin overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve admin dashboard statistics.",
    });
  }
};
