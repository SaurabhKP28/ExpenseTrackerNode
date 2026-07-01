const axios = require("axios");
const { User, Order } = require("../models");
require("dotenv").config();

/**
 * ======================================================
 * CREATE ORDER
 * ======================================================
 */
exports.createOrder = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { amount } = req.body;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: "Invalid amount" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.isPremium) {
      return res.status(400).json({
        message: "You are already a premium user",
        isPremium: true
      });
    }

    const orderId = `order_${Date.now()}`;

    // Create order in DB
    await Order.create({
      _id: orderId,
      user: userId,
      amount,
      status: "PENDING"
    });

    // Call Cashfree
    const response = await axios.post(
      "https://sandbox.cashfree.com/pg/orders",
      {
        order_id: orderId,
        order_amount: amount,
        order_currency: "INR",
        customer_details: {
          customer_id: String(userId),
          customer_email: user.email,
          customer_phone: "9999999999"
        },
        order_meta: {
          return_url: `${process.env.FRONTEND_URL}/payment-status.html?order_id=${orderId}`
        }
      },
      {
        headers: {
          "x-client-id": process.env.CASHFREE_APP_ID,
          "x-client-secret": process.env.CASHFREE_SECRET_KEY,
          "x-api-version": "2022-09-01",
          "content-type": "application/json"
        }
      }
    );

    return res.json({
      paymentSessionId: response.data.payment_session_id,
      orderId
    });

  } catch (error) {
    console.error("Create order error:", error.response?.data || error.message);
    return res.status(500).json({ message: "Payment initiation failed" });
  }
};

/**
 * ======================================================
 * UPDATE ORDER STATUS (MANUAL / WEBHOOK)
 * ======================================================
 */
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { orderStatus } = req.body;

    if (!orderStatus) {
      return res.status(400).json({ message: "Order status required" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Idempotency check
    if (order.status === "PAID") {
      return res.json({
        message: "Order already paid",
        isPremium: true
      });
    }

    order.status = orderStatus;
    await order.save();

    if (orderStatus === "PAID") {
      const user = await User.findById(order.user);
      if (user) {
        user.isPremium = true;
        await user.save();
      }
    }

    return res.json({
      message: `Order updated to ${orderStatus}`,
      isPremium: orderStatus === "PAID"
    });

  } catch (error) {
    console.error("Update order error:", error);
    return res.status(500).json({ message: "Order update failed" });
  }
};

/**
 * ======================================================
 * GET PAYMENT STATUS (POLLING)
 * ======================================================
 */
exports.getPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;

    const existingOrder = await Order.findById(orderId);
    if (!existingOrder) {
      return res.status(404).json({
        orderStatus: "FAILED",
        message: "Order not found"
      });
    }

    // Already paid → no need to hit Cashfree
    if (existingOrder.status === "PAID") {
      return res.json({
        orderStatus: "PAID",
        message: "Order already paid"
      });
    }

    // Call Cashfree
    const response = await axios.get(
      `https://sandbox.cashfree.com/pg/orders/${orderId}`,
      {
        headers: {
          "x-client-id": process.env.CASHFREE_APP_ID,
          "x-client-secret": process.env.CASHFREE_SECRET_KEY,
          "x-api-version": "2022-09-01"
        }
      }
    );

    const cashfreeStatus = response.data.order_status;

    // Only PAID is considered success
    const order = await Order.findById(orderId);
    if (order) {
      order.status = cashfreeStatus;
      await order.save();

      if (cashfreeStatus === "PAID") {
        const user = await User.findById(order.user);
        if (user) {
          user.isPremium = true;
          await user.save();
        }
      }
    }

    return res.json({
      orderStatus: cashfreeStatus,
      message: "Order status updated"
    });

  } catch (error) {
    console.error("Get payment status error:", error.response?.data || error.message);
    return res.status(500).json({
      orderStatus: "FAILED",
      message: "Unable to fetch payment status"
    });
  }
};
