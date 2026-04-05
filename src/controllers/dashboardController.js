const Transaction = require('../models/Transaction');

// GET /api/dashboard/summary — Analyst, Admin
const getSummary = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    const matchStage = Object.keys(dateFilter).length ? { date: dateFilter } : {};

    const [summary] = await Transaction.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalIncome: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
          totalExpenses: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
          totalTransactions: { $sum: 1 },
        },
      },
      {
        $addFields: {
          netBalance: { $subtract: ['$totalIncome', '$totalExpenses'] },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        summary: summary || { totalIncome: 0, totalExpenses: 0, netBalance: 0, totalTransactions: 0 },
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/category-breakdown — Analyst, Admin
const getCategoryBreakdown = async (req, res, next) => {
  try {
    const breakdown = await Transaction.aggregate([
      {
        $group: {
          _id: { category: '$category', type: '$type' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    res.status(200).json({ success: true, data: { breakdown } });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/monthly-trends — Analyst, Admin
const getMonthlyTrends = async (req, res, next) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();

    const trends = await Transaction.aggregate([
      {
        $match: {
          date: {
            $gte: new Date(`${year}-01-01`),
            $lte: new Date(`${year}-12-31`),
          },
        },
      },
      {
        $group: {
          _id: { month: { $month: '$date' }, type: '$type' },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.month': 1 } },
    ]);

    // Restructure into month-based object
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const result = monthNames.map((name, i) => {
      const monthData = trends.filter((t) => t._id.month === i + 1);
      const income = monthData.find((t) => t._id.type === 'income')?.total || 0;
      const expense = monthData.find((t) => t._id.type === 'expense')?.total || 0;
      return { month: name, income, expense, net: income - expense };
    });

    res.status(200).json({ success: true, data: { year, trends: result } });
  } catch (error) {
    next(error);
  }
};

// GET /api/dashboard/recent — All roles
const getRecentActivity = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    const recent = await Transaction.find()
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.status(200).json({ success: true, data: { recent } });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSummary, getCategoryBreakdown, getMonthlyTrends, getRecentActivity };
