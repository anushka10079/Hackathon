const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { dbWrapper: db } = require('../db/database');
const { authenticate, authorize } = require('../middleware/auth');
const { orderRules, idParam, validate } = require('../middleware/validators');

const router = express.Router();

/**
 * POST /api/orders
 * Place a new order
 */
router.post('/', authenticate, orderRules, validate, (req, res) => {
  try {
    const { items, order_type, delivery_address, delivery_notes } = req.body;

    let subtotal = 0;
    const orderItems = [];

    // Validate and calculate prices for each item
    for (const item of items) {
      const menuItem = db.prepare('SELECT * FROM menu_items WHERE id = ? AND is_available = 1').get(item.menu_item_id);
      if (!menuItem) {
        return res.status(400).json({ error: `Menu item ${item.menu_item_id} not found or unavailable.` });
      }

      let itemPrice = menuItem.price;

      // Calculate customization price modifiers
      if (item.customizations && Array.isArray(item.customizations)) {
        for (const choiceId of item.customizations) {
          const choice = db.prepare('SELECT * FROM customization_choices WHERE id = ?').get(choiceId);
          if (choice) {
            itemPrice += choice.price_modifier;
          }
        }
      }

      const totalPrice = itemPrice * item.quantity;
      subtotal += totalPrice;

      orderItems.push({
        id: uuidv4(),
        menu_item_id: item.menu_item_id,
        quantity: item.quantity,
        unit_price: itemPrice,
        total_price: totalPrice,
        special_instructions: item.special_instructions || null,
        customizations: item.customizations ? JSON.stringify(item.customizations) : null
      });
    }

    const tax = Math.round(subtotal * 0.08 * 100) / 100; // 8% tax
    const delivery_fee = order_type === 'delivery' ? 4.99 : 0;
    const total = Math.round((subtotal + tax + delivery_fee) * 100) / 100;

    const orderId = uuidv4();

    // Calculate estimated time
    const maxPrepTime = Math.max(...items.map(item => {
      const mi = db.prepare('SELECT prep_time_minutes FROM menu_items WHERE id = ?').get(item.menu_item_id);
      return mi ? mi.prep_time_minutes : 15;
    }));
    const estimated_time = maxPrepTime + (order_type === 'delivery' ? 20 : 5);

    // Insert order directly (sql.js transactions can be problematic with prepared statements)
    db.prepare(
      `INSERT INTO orders (id, user_id, status, subtotal, tax, delivery_fee, total, delivery_address, delivery_notes, order_type, estimated_time) 
       VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      orderId, req.user.id, subtotal, tax, delivery_fee, total,
      delivery_address || null, delivery_notes || null, order_type, estimated_time
    );

    // Insert order items
    for (const item of orderItems) {
      db.prepare(
        `INSERT INTO order_items (id, order_id, menu_item_id, quantity, unit_price, total_price, special_instructions, customizations) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        item.id, orderId, item.menu_item_id, item.quantity,
        item.unit_price, item.total_price, item.special_instructions, item.customizations
      );
    }

    // Fetch complete order
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const orderItemsResult = db.prepare(`
      SELECT oi.*, mi.name as item_name, mi.image_url 
      FROM order_items oi 
      JOIN menu_items mi ON oi.menu_item_id = mi.id 
      WHERE oi.order_id = ?
    `).all(orderId);

    res.status(201).json({
      message: 'Order placed successfully',
      order: { ...order, items: orderItemsResult }
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to place order.' });
  }
});

/**
 * GET /api/orders
 * Get orders for current user (or all orders for owner/admin)
 */
router.get('/', authenticate, (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = '';
    let countQuery = '';
    const params = [];
    const countParams = [];

    if (req.user.role === 'owner' || req.user.role === 'admin') {
      query = `
        SELECT o.*, u.name as customer_name, u.email as customer_email 
        FROM orders o 
        JOIN users u ON o.user_id = u.id
      `;
      countQuery = 'SELECT COUNT(*) as count FROM orders';
      
      if (status) {
        query += ' WHERE o.status = ?';
        countQuery += ' WHERE status = ?';
        params.push(status);
        countParams.push(status);
      }
    } else {
      query = 'SELECT * FROM orders WHERE user_id = ?';
      countQuery = 'SELECT COUNT(*) as count FROM orders WHERE user_id = ?';
      params.push(req.user.id);
      countParams.push(req.user.id);

      if (status) {
        query += ' AND status = ?';
        countQuery += ' AND status = ?';
        params.push(status);
        countParams.push(status);
      }
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const orders = db.prepare(query).all(...params);
    const { count: totalCount } = db.prepare(countQuery).get(...countParams);

    // Get items for each order
    const ordersWithItems = orders.map(order => {
      const items = db.prepare(`
        SELECT oi.*, mi.name as item_name, mi.image_url 
        FROM order_items oi 
        JOIN menu_items mi ON oi.menu_item_id = mi.id 
        WHERE oi.order_id = ?
      `).all(order.id);
      return { ...order, items };
    });

    res.json({
      orders: ordersWithItems,
      pagination: {
        total: totalCount,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalCount / limit)
      }
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders.' });
  }
});

/**
 * GET /api/orders/:id
 * Get a single order
 */
router.get('/:id', authenticate, idParam, validate, (req, res) => {
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    // Customers can only see their own orders
    if (req.user.role === 'customer' && order.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const items = db.prepare(`
      SELECT oi.*, mi.name as item_name, mi.image_url 
      FROM order_items oi 
      JOIN menu_items mi ON oi.menu_item_id = mi.id 
      WHERE oi.order_id = ?
    `).all(order.id);

    const payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(order.id);

    res.json({ order: { ...order, items, payment } });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Failed to fetch order.' });
  }
});

/**
 * PUT /api/orders/:id/status
 * Update order status (owner/admin only)
 */
router.put('/:id/status', authenticate, authorize('owner', 'admin'), idParam, validate, (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    db.prepare(
      'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(status, req.params.id);

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    res.json({ message: 'Order status updated', order: updated });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

/**
 * PUT /api/orders/:id/cancel
 * Cancel an order (customer can cancel pending orders)
 */
router.put('/:id/cancel', authenticate, idParam, validate, (req, res) => {
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    if (req.user.role === 'customer' && order.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    if (order.status !== 'pending' && req.user.role === 'customer') {
      return res.status(400).json({ error: 'Can only cancel pending orders.' });
    }

    db.prepare(
      'UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run('cancelled', req.params.id);

    // Refund payment if exists
    db.prepare(
      "UPDATE payments SET status = 'refunded' WHERE order_id = ?"
    ).run(req.params.id);

    res.json({ message: 'Order cancelled' });
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({ error: 'Failed to cancel order.' });
  }
});

module.exports = router;
