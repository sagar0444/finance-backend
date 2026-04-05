const express = require('express');
const { body } = require('express-validator');
const {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const transactionValidation = [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('category')
    .isIn(['salary','freelance','investment','rental','food','transport','utilities','healthcare','entertainment','education','shopping','other'])
    .withMessage('Invalid category'),
  body('date').optional().isISO8601().withMessage('Invalid date format'),
  body('notes').optional().isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters'),
];

// All routes require authentication
router.use(authenticate);

router.get('/', authorize('viewer', 'analyst', 'admin'), getAllTransactions);
router.get('/:id', authorize('viewer', 'analyst', 'admin'), getTransactionById);
router.post('/', authorize('analyst', 'admin'), transactionValidation, validate, createTransaction);
router.put('/:id', authorize('analyst', 'admin'), transactionValidation, validate, updateTransaction);
router.delete('/:id', authorize('admin'), deleteTransaction);

module.exports = router;
