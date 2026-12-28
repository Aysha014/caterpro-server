
import { randomUUID } from "crypto";
import Payment from "../models/Payment.js";
import Booking from "../models/Booking.js";
import { db } from "../config/mongoClient.js";
import { ObjectId } from "mongodb";

const getGatewayBaseUrl = () =>
  process.env.SSLCOMMERZ_IS_LIVE === "true"
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";

// Customer: create a hosted checkout session.
export const initiatePayment = async (req, res) => {
  try {
    const { bookingId, customerName, customerPhone } = req.body;

    if (!bookingId || !customerName || !customerPhone) {
      return res.status(400).json({
        success: false,
        message: "Booking ID, customer name and phone are required.",
      });
    }

    const storeId = process.env.SSLCOMMERZ_STORE_ID;
    const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
    const serverUrl = process.env.SERVER_URL;
    const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

    if (!storeId || !storePassword || !serverUrl) {
      return res.status(503).json({
        success: false,
        message: "SSLCommerz credentials or SERVER_URL are not configured.",
      });
    }

    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    if (booking.customer !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You can only pay for your own bookings.",
      });
    }

    if (booking.status !== "Completed") {
  return res.status(400).json({
    success: false,
    message: "Payment is available only after service completion.",
  });
}

    const amount = Number(booking.totalAmount);

    if (!Number.isFinite(amount) || amount < 10 || amount > 500000) {
      return res.status(400).json({
        success: false,
        message: "Booking amount must be between BDT 10 and BDT 500,000.",
      });
    }

    let payment = await Payment.findOne({ booking: booking._id });

    if (payment?.status === "Paid") {
      return res.status(409).json({
        success: false,
        message: "This booking has already been paid.",
      });
    }

    const transactionId = `CP-${randomUUID().replaceAll("-", "").slice(0, 24)}`;

    if (payment) {
      payment.customer = booking.customer;
      payment.manager = booking.manager;
      payment.amount = amount;
      payment.transactionId = transactionId;
      payment.status = "Pending";
      payment.gatewayResponse = null;
      payment.paidAt = null;
      await payment.save();
    } else {
      payment = await Payment.create({
        booking: booking._id,
        customer: booking.customer,
        manager: booking.manager,
        amount,
        transactionId,
        gateway: "SSLCommerz",
        status: "Pending",
      });
    }

    const formData = new URLSearchParams({
      store_id: storeId,
      store_passwd: storePassword,
      total_amount: amount.toFixed(2),
      currency: "BDT",
      tran_id: transactionId,
      success_url: `${serverUrl}/api/payments/success`,
      fail_url: `${serverUrl}/api/payments/fail`,
      cancel_url: `${serverUrl}/api/payments/cancel`,
      ipn_url: `${serverUrl}/api/payments/ipn`,
      cus_name: String(customerName).slice(0, 100),
      cus_email: req.user.email || "customer@caterpro.local",
      cus_add1: String(booking.eventLocation).slice(0, 100),
      cus_city: "Dhaka",
      cus_country: "Bangladesh",
      cus_phone: String(customerPhone).slice(0, 20),
      shipping_method: "NO",
      product_name: booking.packageSnapshot.name.slice(0, 100),
      product_category: "Catering Service",
      product_profile: "general",
      value_a: String(booking._id),
    });

    const gatewayResponse = await fetch(
      `${getGatewayBaseUrl()}/gwprocess/v4/api.php`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      }
    );

    const gatewayData = await gatewayResponse.json();

    if (!gatewayResponse.ok || gatewayData.status !== "SUCCESS" || !gatewayData.GatewayPageURL) {
      payment.status = "Failed";
      payment.gatewayResponse = {
        failedreason: gatewayData.failedreason || "Unable to create checkout session",
      };
      await payment.save();

      return res.status(502).json({
        success: false,
        message: "Could not start SSLCommerz checkout.",
      });
    }

    payment.gatewayResponse = {
      sessionkey: gatewayData.sessionkey || null,
    };
    await payment.save();

    return res.status(200).json({
      success: true,
      message: "Payment session created.",
      data: {
        paymentId: payment._id,
        transactionId,
        amount,
        checkoutUrl: gatewayData.GatewayPageURL,
      },
    });
  } catch (error) {
    console.error("Payment initiation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to initiate payment.",
    });
  }
};

// Validate a transaction directly with SSLCommerz.

const validateTransaction = async (payload) => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

  if (!storeId || !storePassword || !payload.val_id || !payload.tran_id) {
    return false;
  }

  const payment = await Payment.findOne({
    transactionId: payload.tran_id,
  });

  if (!payment) return false;

  const validationUrl = new URL(
    `${getGatewayBaseUrl()}/validator/api/validationserverAPI.php`
  );

  validationUrl.searchParams.set("val_id", payload.val_id);
  validationUrl.searchParams.set("store_id", storeId);
  validationUrl.searchParams.set("store_passwd", storePassword);
  validationUrl.searchParams.set("format", "json");

  const response = await fetch(validationUrl);

  if (!response.ok) return false;

  const result = await response.json();

  const validStatus = ["VALID", "VALIDATED"].includes(result.status);

  const validTransaction =
    result.tran_id === payment.transactionId &&
    Number(result.amount).toFixed(2) === Number(payment.amount).toFixed(2) &&
    result.currency === "BDT" &&
    result.currency_type === "BDT" &&
    String(result.value_a) === String(payment.booking) &&
    Number(result.risk_level) === 0;

  if (!validStatus || !validTransaction) {
    return false;
  }

  // Allow repeated callbacks for the same verified transaction.
  if (payment.status === "Paid") {
    return payment.gatewayResponse?.val_id === result.val_id;
  }

  if (payment.status !== "Pending") {
    return false;
  }

  payment.status = "Paid";
  payment.paidAt = new Date();
  payment.gatewayResponse = {
    val_id: result.val_id,
    bank_tran_id: result.bank_tran_id,
    card_type: result.card_type,
    currency: result.currency,
    currency_type: result.currency_type,
    validated_status: result.status,
    risk_level: result.risk_level,
  };

  await payment.save();

  return true;
};


// SSLCommerz success callback.
export const paymentSuccess = async (req, res) => {
  try {
    const valid = await validateTransaction(req.body);
    const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

    if (valid) {
      return res.redirect(`${clientUrl}/payment/success`);
    }

    return res.redirect(`${clientUrl}/payment/failed`);
  } catch (error) {
    console.error("Payment success callback error:", error);
    return res.redirect(
      `${process.env.CLIENT_URL || "http://localhost:3000"}/payment/failed`
    );
  }
};

// SSLCommerz failure/cancellation callbacks.
const markPaymentFailed = async (req, res) => {
  try {
    const { tran_id } = req.body;

    if (tran_id) {
      await Payment.updateOne(
        { transactionId: tran_id, status: "Pending" },
        {
          $set: {
            status: "Failed",
            gatewayResponse: { callbackStatus: req.body.status || "FAILED" },
          },
        }
      );
    }

    return res.redirect(
      `${process.env.CLIENT_URL || "http://localhost:3000"}/payment/failed`
    );
  } catch (error) {
    console.error("Payment failure callback error:", error);
    return res.status(500).send("Payment callback failed.");
  }
};

export const paymentFail = markPaymentFailed;
export const paymentCancel = markPaymentFailed;

// SSLCommerz server-to-server IPN notification.
export const paymentIPN = async (req, res) => {
  try {
    if (req.body.status === "VALID") {
      const valid = await validateTransaction(req.body);

      return res.status(valid ? 200 : 400).json({
        success: valid,
        message: valid ? "Payment verified." : "Payment validation failed.",
      });
    }

    if (["FAILED", "CANCELLED", "EXPIRED", "UNATTEMPTED"].includes(req.body.status)) {
      await Payment.updateOne(
        { transactionId: req.body.tran_id, status: "Pending" },
        {
          $set: {
            status: "Failed",
            gatewayResponse: { callbackStatus: req.body.status },
          },
        }
      );
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Payment IPN error:", error);
    return res.status(500).json({ success: false });
  }
};

// Customer payment history.
export const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ customer: req.user.id })
      .populate("booking", "eventType eventDate status guestCount totalAmount")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to fetch payments." });
  }
};

// Manager payment history.

export const getManagerPayments = async (req, res) => {
  try {
    const payments = await Payment.find({
      manager: String(req.user.id),
    })
      .populate(
        "booking",
        "eventType eventDate status guestCount totalAmount packageSnapshot"
      )
      .sort({ createdAt: -1 });

    const customerIds = [
      ...new Set(payments.map((payment) => payment.customer)),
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

    const enrichedPayments = payments.map((payment) => {
      const customer = customerMap.get(payment.customer);

      return {
        ...payment.toObject(),
        customerName: customer?.name || "Customer",
        customerEmail: customer?.email || "",
        customerPhone: customer?.phone || "",
      };
    });

    return res.status(200).json({
      success: true,
      count: enrichedPayments.length,
      data: enrichedPayments,
    });
  } catch (error) {
    console.error("Get manager payments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch payments.",
    });
  }
};


// Admin payment history.
export const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate("booking", "eventType eventDate status guestCount totalAmount")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to fetch payments." });
  }
};
