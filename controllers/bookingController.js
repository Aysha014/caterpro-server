
import mongoose from "mongoose";

import Booking from "../models/Booking.js";
import Package from "../models/Package.js";
import { db } from "../config/mongoClient.js";
import { ObjectId } from "mongodb";

// Customer: Create a booking
export const createBooking = async (req, res) => {
    try {
        const {
            packageId,
            eventType,
            eventDate,
            eventLocation,
            guestCount,
            specialInstructions,
        } = req.body;

        if (
            !packageId ||
            !eventType?.trim() ||
            !eventDate ||
            !eventLocation?.trim() ||
            guestCount === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required booking information",
            });
        }

        if (!mongoose.isValidObjectId(packageId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid package ID",
            });
        }

        const packageData = await Package.findOne({
            _id: packageId,
            isActive: true,
        });

        if (!packageData) {
            return res.status(404).json({
                success: false,
                message: "Package not found or unavailable",
            });
        }

        if (!packageData.manager) {
            return res.status(400).json({
                success: false,
                message: "Package has no assigned manager",
            });
        }

        const guests = Number(guestCount);
        const date = new Date(eventDate);

        if (
            !Number.isInteger(guests) ||
            guests < packageData.minGuests
        ) {
            return res.status(400).json({
                success: false,
                message: `Minimum guest count is ${packageData.minGuests}`,
            });
        }

        if (Number.isNaN(date.getTime()) || date <= new Date()) {
            return res.status(400).json({
                success: false,
                message: "Event date must be in the future",
            });
        }

        const totalAmount = guests * packageData.pricePerPerson;

        const booking = await Booking.create({
            customer: String(req.user.id),
            manager: String(packageData.manager),
            package: packageData._id,
            eventType: eventType.trim(),
            eventDate: date,
            eventLocation: eventLocation.trim(),
            guestCount: guests,
            specialInstructions: specialInstructions || "",
            pricePerPerson: packageData.pricePerPerson,
            totalAmount,
            packageSnapshot: {
                name: packageData.name,
                image: packageData.image,
                pricePerPerson: packageData.pricePerPerson,
                menuItems: packageData.menuItems.map((item) => ({
                    name: item.name,
                    image: item.image,
                    description: item.description,
                    foodCategory: item.foodCategory,
                })),
            },
        });

        return res.status(201).json({
            success: true,
            message: "Booking created successfully",
            data: booking,
        });
    } catch (error) {
        console.error("Create booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create booking",
        });
    }
};

// Customer: Get own bookings
export const getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({
            customer: String(req.user.id),
        })
            .populate("package", "name image")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings,
        });
    } catch (error) {
        console.error("Get customer bookings error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve bookings",
        });
    }
};

// Manager: Get bookings assigned to the logged-in manager

export const getManagerBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      manager: String(req.user.id),
    })
      .populate(
        "package",
        "name image pricePerPerson minGuests menuItems category"
      )
      .sort({ createdAt: -1 });

    // Retrieve customer details from Better Auth users collection.
    const customerIds = [
      ...new Set(bookings.map((booking) => booking.customer)),
    ].filter((id) => ObjectId.isValid(id));

    const customers = customerIds.length
      ? await db.collection("users").find(
          {
            _id: {
              $in: customerIds.map((id) => new ObjectId(id)),
            },
          },
          {
            projection: {
              name: 1,
              email: 1,
              phone: 1,
            },
          }
        ).toArray()
      : [];

    const customerMap = new Map(
      customers.map((customer) => [
        customer._id.toString(),
        customer,
      ])
    );

    const enrichedBookings = bookings.map((booking) => {
      const customer = customerMap.get(booking.customer);

      return {
        ...booking.toObject(),

        customerName: customer?.name || "Customer",
        customerEmail: customer?.email || "",
        customerPhone: customer?.phone || "",

        // Preserve the original package details at booking time.
        packageSnapshot: booking.packageSnapshot,
      };
    });

    return res.status(200).json({
      success: true,
      count: enrichedBookings.length,
      data: enrichedBookings,
    });
  } catch (error) {
    console.error("Get manager bookings error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch manager bookings",
    });
  }
};


// Admin: Get all bookings
export const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find()
            .populate("package", "name image")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings,
        });
    } catch (error) {
        console.error("Get all bookings error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve bookings",
        });
    }
};

// Customer, manager or admin: Get booking details
export const getBookingById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID",
            });
        }

        const booking = await Booking.findById(req.params.id)
            .populate("package", "name image");

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found",
            });
        }

        const userId = String(req.user.id);

        const isCustomer = String(booking.customer) === userId;
        const isManager = String(booking.manager) === userId;
        const isAdmin = req.user.role === "admin";

        if (!isCustomer && !isManager && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to view this booking",
            });
        }

        return res.status(200).json({
            success: true,
            data: booking,
        });
    } catch (error) {
        console.error("Get booking details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve booking",
        });
    }
};

// Manager: Update booking status
export const updateBookingStatus = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID",
            });
        }

        const { status } = req.body;

        const allowedStatuses = [
            "Confirmed",
            "Preparation",
            "In Progress",
            "Completed",
            "Rejected",
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking status",
            });
        }

        const booking = await Booking.findOne({
            _id: req.params.id,
            manager: String(req.user.id),
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found or you do not have permission",
            });
        }

        const allowedTransitions = {
            Pending: ["Confirmed", "Rejected"],
            Confirmed: ["Preparation", "Rejected"],
            Preparation: ["In Progress", "Rejected"],
            "In Progress": ["Completed"],
        };

        const nextStatuses = allowedTransitions[booking.status] || [];

        if (!nextStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Cannot change booking status from ${booking.status} to ${status}`,
            });
        }

        booking.status = status;
        await booking.save();

        return res.status(200).json({
            success: true,
            message: "Booking status updated successfully",
            data: booking,
        });
    } catch (error) {
        console.error("Update booking status error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update booking status",
        });
    }
};

// Customer: Cancel own pending booking
export const cancelBooking = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID",
            });
        }

        const booking = await Booking.findOne({
            _id: req.params.id,
            customer: String(req.user.id),
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found",
            });
        }

        if (booking.status !== "Pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending bookings can be cancelled",
            });
        }

        booking.status = "Cancelled";
        await booking.save();

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: booking,
        });
    } catch (error) {
        console.error("Cancel booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to cancel booking",
        });
    }
};
