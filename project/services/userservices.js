const Expense = require('../models/Expense');

const getExpenses = async (req, query = {}) => {
  const userId = req.user.id;

  return await Expense.find({
    user: userId,
    ...query
  }).sort({ createdAt: -1 });
};

module.exports = {
  getExpenses
};
