// models/index.js

const User = require("./User");
const Expense = require("./Expense");
const Order = require("./Order");
const ForgotPasswordRequest = require("./ForgotPasswordRequest");

module.exports = {
  User,
  Expense,
  Order,
  ForgotPasswordRequest,
};