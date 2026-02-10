const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { dbWrapper: db } = require('../db/database');
const { authenticate } = require('../middleware/auth');
const { paymentRules, validate } = require('../middleware/validators');

const router = express.Router();

/**
 * POST /api/payments
 * Process a payment for an order
 * Note: This simulates payment processing. In production, integrate with
 * Stripe, PayPal SDK, etc. and ensure PCI DSS compliance.
 */
router.post('/', authenticate, paymentRules, validate, (req, res) => {
  try {
    const { order_id, method, card_last_four } = req.body;

    // Verify order exists and belongs to user
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(order_id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (order.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    // Check if payment already exists
    const existingPayment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(order_id);
    if (existingPayment && existingPayment.status === 'completed') {
      return res.status(400).json({ error: 'Payment already completed for this order.' });
    }

    const paymentId = uuidv4();
    const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Simulate payment processing
    // In production: call Stripe/PayPal API here
    const paymentStatus = 'completed'; // Simulated success

    // Create or update payment record (sql.js transactions can be problematic)
    if (existingPayment) {
      db.prepare(
        `UPDATE payments SET method = ?, status = ?, transaction_id = ?, card_last_four = ? WHERE id = ?`
      ).run(method, paymentStatus, transactionId, card_last_four || null, existingPayment.id);
    } else {
      db.prepare(
        `INSERT INTO payments (id, order_id, user_id, amount, method, status, transaction_id, card_last_four) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(paymentId, order_id, req.user.id, order.total, method, paymentStatus, transactionId, card_last_four || null);
    }

    // Update order status to confirmed
    if (paymentStatus === 'completed') {
      db.prepare(
        "UPDATE orders SET status = 'confirmed', updated_at = CURRENT_TIMESTAMP WHERE id = ?"
      ).run(order_id);
    }

    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(order_id);

    res.status(201).json({
      message: 'Payment processed successfully',
      payment: {
        ...payment,
        // Never expose full card details
        card_last_four: payment.card_last_four ? `****${payment.card_last_four}` : null
      }
    });
  } catch (error) {
    console.error('Payment error:', error);
    res.status(500).json({ error: 'Payment processing failed.' });
  }
});

/**
 * GET /api/payments/:orderId
 * Get payment details for an order
 */
router.get('/:orderId', authenticate, (req, res) => {
  try {
    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(req.params.orderId);
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found.' });
    }

    // Only the customer or owner can see the payment
    if (req.user.role === 'customer' && payment.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    res.json({
      payment: {
        ...payment,
        card_last_four: payment.card_last_four ? `****${payment.card_last_four}` : null
      }
    });
  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({ error: 'Failed to fetch payment.' });
  }
});

module.exports = router;
