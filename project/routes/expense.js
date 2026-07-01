const express = require("express");
const router = express.Router();
const { Expense, User } = require("../models");
const authenticateToken = require("../middleware/auth");
const premiumController = require('../controllers/premiumController');

// Add an expense
router.post("/", authenticateToken, async (req, res) => {
    try {
        const { amount, category, description, frequency } = req.body;

        if (!amount || !category) {
            return res.status(400).json({ error: "Amount and category are required" });
        }

        const expense = await Expense.create({
            user: req.user._id,
            amount: parseFloat(amount),
            category,
            description,
            frequency
        });

        await User.findByIdAndUpdate(req.user._id, {
            $inc: { totalExpense: parseFloat(amount) }
        });

        res.status(201).json(expense);
    } catch (error) {
        console.error("Error adding expense:", error);
        res.status(500).json({ error: "Failed to add expense" });
    }
});

// Fetch all expenses with pagination
router.get("/", authenticateToken, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const count = await Expense.countDocuments({ user: req.user._id });
        const rows = await Expense.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .skip(offset)
            .limit(limit);

        res.json({
            expenses: rows,
            total: count,
            totalPages: Math.ceil(count / limit),
            currentPage: page
        });
    } catch (error) {
        console.error("Error fetching expenses:", error);
        res.status(500).json({ error: "Failed to fetch expenses" });
    }
});

// Update an expense
router.put("/:id", authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { amount, category, description, frequency } = req.body;

    try {
        const expense = await Expense.findOne({
            _id: id,
            user: req.user._id
        });

        if (!expense) {
            return res.status(404).json({ message: 'Expense not found or unauthorized' });
        }

        const oldAmount = parseFloat(expense.amount);
        const newAmount = parseFloat(amount);
        const difference = newAmount - oldAmount;

        expense.amount = newAmount;
        expense.category = category;
        expense.description = description;
        expense.frequency = frequency;

        await expense.save();

        if (difference !== 0) {
            await User.findByIdAndUpdate(req.user._id, {
                $inc: { totalExpense: difference }
            });
        }

        res.status(200).json(expense);
    } catch (error) {
        console.error("Error updating expense:", error);
        res.status(500).json({ error: "Failed to update expense" });
    }
});

// Delete an expense
router.delete("/:id", authenticateToken, async (req, res) => {
    try {
        const expense = await Expense.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!expense) {
            return res.status(404).json({ error: "Expense not found" });
        }

        await User.findByIdAndUpdate(req.user._id, {
            $inc: { totalExpense: -expense.amount }
        });

        await Expense.findByIdAndDelete(req.params.id);

        res.json({ message: "Expense deleted successfully" });
    } catch (error) {
        console.error("Error deleting expense:", error);
        res.status(500).json({ error: "Failed to delete expense" });
    }
});

// Generate report - Premium feature
router.get('/report/:timeframe', authenticateToken, async (req, res) => {
    try {
        if (!req.user.isPremium) {
            return res.status(403).json({ 
                error: "Premium feature. Please upgrade to access reports." 
            });
        }

        req.query.timeframe = req.params.timeframe;
        await premiumController.generateReport(req, res);
        
    } catch (error) {
        console.error("Error generating report:", error);
        res.status(500).json({ error: "Failed to generate report" });
    }
});

module.exports = router;
