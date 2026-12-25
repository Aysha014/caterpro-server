
import mongoose from "mongoose";

const packageSnapshotSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    pricePerPerson: {
      type: Number,
      required: true,
    },

    menuItems: [
      {
        name: String,
        image: String,
        description: String,
        foodCategory: String,
      },
    ],
  },
  {
    _id: false,
  }
);

const bookingSchema = new mongoose.Schema(
  {
    customer: {
      type: String,
      required: [true, "Customer ID is required"],
    },

    manager: {
      type: String,
      required: [true, "Manager ID is required"],
    },

    package: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Package",
      required: [true, "Package ID is required"],
    },

    eventType: {
      type: String,
      required: [true, "Event type is required"],
      trim: true,
    },

    eventDate: {
      type: Date,
      required: [true, "Event date is required"],
    },

    eventLocation: {
      type: String,
      required: [true, "Event location is required"],
      trim: true,
    },

    guestCount: {
      type: Number,
      required: [true, "Guest count is required"],
      min: [1, "Guest count must be at least 1"],
    },

    specialInstructions: {
      type: String,
      default: "",
      trim: true,
    },

    pricePerPerson: {
      type: Number,
      required: [true, "Price per person is required"],
      min: 0,
    },

    totalAmount: {
      type: Number,
      required: [true, "Total amount is required"],
      min: 0,
    },

    packageSnapshot: {
      type: packageSnapshotSchema,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Confirmed",
        "Preparation",
        "In Progress",
        "Completed",
        "Rejected",
        "Cancelled",
      ],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
