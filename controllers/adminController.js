
import { db } from "../config/mongoClient.js";
import Package from "../models/Package.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import { ObjectId } from "mongodb";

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

// Admin: Get all catering managers
export const getAllManagers = async (req, res) => {
    try {
        const usersCollection = db.collection("users");

        const managers = await usersCollection
            .find(
                { role: "manager" },
                {
                    projection: {
                        password: 0,
                        token: 0,
                        sessions: 0,
                    },
                }
            )
            .sort({ createdAt: -1 })
            .toArray();

        return res.status(200).json({
            success: true,
            count: managers.length,
            data: managers,
        });
    } catch (error) {
        console.error("Get all managers error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve catering managers.",
        });
    }
};



// Admin: Authorize an existing customer as a catering manager
export const authorizeManager = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId || typeof userId !== "string") {
            return res.status(400).json({
                success: false,
                message: "A valid user ID is required.",
            });
        }

        const usersCollection = db.collection("users");

        // Support the user ID field used by Better Auth's MongoDB adapter.
        const customer = await usersCollection.findOne({
            $or: [
                ...(ObjectId.isValid(userId)
                    ? [{ _id: new ObjectId(userId) }]
                    : []),
                { id: userId },
            ],
            role: "customer",
        });

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found or already has another role.",
            });
        }

        await usersCollection.updateOne(
            { _id: customer._id },
            {
                $set: {
                    role: "manager",
                    isActive: true,
                },
            }
        );

        return res.status(200).json({
            success: true,
            message: "Customer successfully authorized as a catering manager.",
        });
    } catch (error) {
        console.error("Authorize manager error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to authorize catering manager.",
        });
    }
};


// Admin: Activate or deactivate a manager
export const updateManagerStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid manager ID.",
      });
    }

    const usersCollection = db.collection("users");

    const result = await usersCollection.updateOne(
      {
        _id: new ObjectId(userId),
        role: "manager",
      },
      {
        $set: { isActive },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Manager not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Manager ${isActive ? "activated" : "deactivated"} successfully.`,
      data: { userId, isActive },
    });
  } catch (error) {
    console.error("Update manager status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update manager status.",
    });
  }
};


 // Admin: Get packages belonging to a specific manager
export const getManagerPackages = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid manager ID.",
      });
    }

    const usersCollection = db.collection("users");

    const manager = await usersCollection.findOne({
      _id: new ObjectId(userId),
      role: "manager",
    });

    if (!manager) {
      return res.status(404).json({
        success: false,
        message: "Manager not found.",
      });
    }

    const packages = await Package.find({
      manager: userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: packages.length,
      data: packages,
    });
  } catch (error) {
    console.error("Get manager packages error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve manager packages.",
    });
  }
};

// Admin: Get bookings belonging to a specific manager
export const getManagerBookings = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid manager ID.",
      });
    }

    const usersCollection = db.collection("users");

    const manager = await usersCollection.findOne({
      _id: new ObjectId(userId),
      role: "manager",
    });

    if (!manager) {
      return res.status(404).json({
        success: false,
        message: "Manager not found.",
      });
    }

    const bookings = await Booking.find({
      manager: userId,
    })
      .populate("package", "name image pricePerPerson")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    console.error("Get manager bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve manager bookings.",
    });
  }
};

// Admin: Get all registered customers
export const getAllCustomers = async (req, res) => {
  try {
    const customers = await db.collection("users")
      .find(
        { role: "customer" },
        {
          projection: {
            name: 1,
            email: 1,
            image: 1,
            phone: 1,
            role: 1,
            isActive: 1,
            createdAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      count: customers.length,
      data: customers,
    });
  } catch (error) {
    console.error("Get all customers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve customers.",
    });
  }
};


// Admin: Activate or deactivate a customer
export const updateCustomerStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    const result = await db.collection("users").updateOne(
      {
        _id: new ObjectId(userId),
        role: "customer",
      },
      {
        $set: { isActive },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Customer ${isActive ? "activated" : "deactivated"} successfully.`,
      data: { userId, isActive },
    });
  } catch (error) {
    console.error("Update customer status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update customer status.",
    });
  }
};