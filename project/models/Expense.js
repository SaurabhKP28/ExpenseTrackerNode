/*
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Expense = sequelize.define('Expense', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  amount: {
    type: DataTypes.FLOAT,
    allowNull: false
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.STRING
  },
  frequency: {
    type: DataTypes.STRING,
    defaultValue: 'one-time'
  },
  UserId: {
    type: DataTypes.INTEGER,
    allowNull: false
  }
});

module.exports = Expense;
*/

const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema({

  amount: {
    type: Number,
    required: true
  },

  category: {
    type: String,
    required: true
  },

  description: String,

  frequency: {
    type: String,
    default: "one-time"
  },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }

}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

module.exports = mongoose.model("Expense", expenseSchema);