const express = require('express');
const {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentActivity,
} = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/summary', authorize('analyst', 'admin'), getSummary);
router.get('/category-breakdown', authorize('analyst', 'admin'), getCategoryBreakdown);
router.get('/monthly-trends', authorize('analyst', 'admin'), getMonthlyTrends);
router.get('/recent', authorize('viewer', 'analyst', 'admin'), getRecentActivity);

module.exports = router;
