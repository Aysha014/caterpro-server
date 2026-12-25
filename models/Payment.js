
import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "Booking ID is required"],
    },

    customer: {
      type: String,
      required: [true, "Customer ID is required"],
    },

    manager: {
      type: String,
      required: [true, "Manager ID is required"],
    },

    amount: {
      type: Number,
      required: [true, "Payment amount is required"],
      min: [0, "Payment amount cannot be negative"],
    },

    transactionId: {
      type: String,
      required: [true, "Transaction ID is required"],
      unique: true,
      trim: true,
    },

    gateway: {
      type: String,
      enum: ["SSLCommerz"],
      default: "SSLCommerz",
      required: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "Refunded"],
      default: "Pending",
    },

    gatewayResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Only one successful payment per booking.
paymentSchema.index(
  { booking: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "Paid" },
  }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
