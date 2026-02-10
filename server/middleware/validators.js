const { body, param, query, validationResult } = require('express-validator');

/**
 * Middleware to check validation results
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
}

// Auth validation rules
const registerRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and number'),
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
];

const loginRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

// Menu item validation rules
const menuItemRules = [
  body('name').trim().isLength({ min: 2, max: 200 }).withMessage('Name must be 2-200 characters'),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('category_id').notEmpty().withMessage('Category is required'),
  body('is_vegetarian').optional().isBoolean(),
  body('is_vegan').optional().isBoolean(),
  body('is_gluten_free').optional().isBoolean(),
  body('spice_level').optional().isInt({ min: 0, max: 3 }),
  body('prep_time_minutes').optional().isInt({ min: 1, max: 120 }),
  body('calories').optional().isInt({ min: 0 }),
];

// Category validation rules
const categoryRules = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('description').optional().trim().isLength({ max: 500 }),
];

// Order validation rules
const orderRules = [
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.menu_item_id').notEmpty().withMessage('Menu item ID is required'),
  body('items.*.quantity').isInt({ min: 1, max: 50 }).withMessage('Quantity must be 1-50'),
  body('items.*.special_instructions').optional().trim().isLength({ max: 500 }),
  body('order_type').isIn(['delivery', 'pickup']).withMessage('Order type must be delivery or pickup'),
  body('delivery_address').if(body('order_type').equals('delivery')).notEmpty().withMessage('Delivery address required for delivery orders'),
  body('delivery_notes').optional().trim().isLength({ max: 500 }),
];

// Payment validation rules
const paymentRules = [
  body('order_id').notEmpty().withMessage('Order ID is required'),
  body('method').isIn(['credit_card', 'debit_card', 'paypal', 'cash']).withMessage('Invalid payment method'),
  body('card_last_four').if(body('method').isIn(['credit_card', 'debit_card'])).matches(/^\d{4}$/).withMessage('Card last four digits required'),
];

// ID param validation
const idParam = [
  param('id').notEmpty().withMessage('ID is required'),
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  menuItemRules,
  categoryRules,
  orderRules,
  paymentRules,
  idParam,
};
