const User = require("../models/User");
const Expense = require("../models/Expense");

const { Parser } = require("json2csv");
const fs = require("fs");
const path = require("path");
const os = require("os");

// Leaderboard
const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await User.find(
      {},
      {
        name: 1,
        totalExpense: 1,
      }
    )
      .sort({ totalExpense: -1 })
      .limit(10);

    res.status(200).json(leaderboard);
  } catch (error) {
    console.error("Leaderboard Error:", error);

    res.status(500).json({
      success: false,
      message: "Error fetching leaderboard",
      error: error.message,
    });
  }
};

// Generate Expense Report
const generateReport = async (req, res) => {
  try {
    const userId = req.user._id;
    const { timeframe } = req.query;

    const dateFilter = {};
    const now = new Date();

    if (timeframe === "daily") {
      dateFilter.createdAt = {
        $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      };
    } else if (timeframe === "weekly") {
      const lastWeek = new Date();
      lastWeek.setDate(lastWeek.getDate() - 7);

      dateFilter.createdAt = {
        $gte: lastWeek,
      };
    } else if (timeframe === "monthly") {
      const lastMonth = new Date();
      lastMonth.setMonth(lastMonth.getMonth() - 1);

      dateFilter.createdAt = {
        $gte: lastMonth,
      };
    }

    // Get Expenses
    const expenses = await Expense.find({
      user: userId,
      ...dateFilter,
    }).sort({ createdAt: -1 });

    // Category Totals
    const categoryTotals = await Expense.aggregate([
      {
        $match: {
          user: userId,
          ...dateFilter,
        },
      },
      {
        $group: {
          _id: "$category",
          total: {
            $sum: "$amount",
          },
        },
      },
      {
        $project: {
          _id: 0,
          category: "$_id",
          total: 1,
        },
      },
    ]);

    // Total Amount
    const totalResult = await Expense.aggregate([
      {
        $match: {
          user: userId,
          ...dateFilter,
        },
      },
      {
        $group: {
          _id: null,
          totalAmount: {
            $sum: "$amount",
          },
        },
      },
    ]);

    const totalAmount =
      totalResult.length > 0 ? totalResult[0].totalAmount : 0;

    res.status(200).json({
      success: true,
      timeframe,
      totalAmount,
      categoryTotals,
      expenses,
    });
  } catch (error) {
    console.error("Generate Report Error:", error);

    res.status(500).json({
      success: false,
      message: "Error generating report",
      error: error.message,
    });
  }
};

module.exports = {
  getLeaderboard,
  generateReport,
};