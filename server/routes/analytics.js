const express = require('express');
const { dbWrapper: db } = require('../db/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/analytics/overview
 * Get sales overview dashboard data (owner/admin only)
 */
router.get('/overview', authenticate, authorize('owner', 'admin'), (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const daysAgo = `datetime('now', '-${parseInt(period)} days')`;

    // Total revenue
    const revenue = db.prepare(`
      SELECT COALESCE(SUM(total), 0) as total_revenue,
             COALESCE(SUM(tax), 0) as total_tax,
             COUNT(*) as total_orders
      FROM orders 
      WHERE status != 'cancelled' AND created_at >= ${daysAgo}
    `).get();

    // Orders by status
    const ordersByStatus = db.prepare(`
      SELECT status, COUNT(*) as count 
      FROM orders 
      WHERE created_at >= ${daysAgo}
      GROUP BY status
    `).all();

    // Today's stats
    const today = db.prepare(`
      SELECT COALESCE(SUM(total), 0) as revenue,
             COUNT(*) as orders
      FROM orders 
      WHERE status != 'cancelled' AND DATE(created_at) = DATE('now')
    `).get();

    // Average order value
    const avgOrder = db.prepare(`
      SELECT COALESCE(AVG(total), 0) as avg_order_value
      FROM orders 
      WHERE status != 'cancelled' AND created_at >= ${daysAgo}
    `).get();

    // Total customers
    const customers = db.prepare(`
      SELECT COUNT(DISTINCT user_id) as total_customers 
      FROM orders 
      WHERE created_at >= ${daysAgo}
    `).get();

    res.json({
      overview: {
        total_revenue: Math.round(revenue.total_revenue * 100) / 100,
        total_tax: Math.round(revenue.total_tax * 100) / 100,
        total_orders: revenue.total_orders,
        today_revenue: Math.round(today.revenue * 100) / 100,
        today_orders: today.orders,
        avg_order_value: Math.round(avgOrder.avg_order_value * 100) / 100,
        total_customers: customers.total_customers,
        orders_by_status: ordersByStatus
      }
    });
  } catch (error) {
    console.error('Analytics overview error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics.' });
  }
});

/**
 * GET /api/analytics/sales
 * Get daily sales data (owner/admin only)
 */
router.get('/sales', authenticate, authorize('owner', 'admin'), (req, res) => {
  try {
    const { period = '30' } = req.query;

    const sales = db.prepare(`
      SELECT DATE(created_at) as date,
             COALESCE(SUM(total), 0) as revenue,
             COUNT(*) as orders
      FROM orders 
      WHERE status != 'cancelled' 
        AND created_at >= datetime('now', '-${parseInt(period)} days')
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `).all();

    res.json({ sales });
  } catch (error) {
    console.error('Sales analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch sales data.' });
  }
});

/**
 * GET /api/analytics/popular-items
 * Get most popular menu items (owner/admin only)
 */
router.get('/popular-items', authenticate, authorize('owner', 'admin'), (req, res) => {
  try {
    const { period = '30', limit = '10' } = req.query;

    const items = db.prepare(`
      SELECT mi.name, mi.price, mi.id,
             SUM(oi.quantity) as total_ordered,
             SUM(oi.total_price) as total_revenue
      FROM order_items oi
      JOIN menu_items mi ON oi.menu_item_id = mi.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status != 'cancelled'
        AND o.created_at >= datetime('now', '-${parseInt(period)} days')
      GROUP BY mi.id
      ORDER BY total_ordered DESC
      LIMIT ?
    `).all(parseInt(limit));

    res.json({ items });
  } catch (error) {
    console.error('Popular items error:', error);
    res.status(500).json({ error: 'Failed to fetch popular items.' });
  }
});

/**
 * GET /api/analytics/revenue-by-category
 * Get revenue breakdown by category (owner/admin only)
 */
router.get('/revenue-by-category', authenticate, authorize('owner', 'admin'), (req, res) => {
  try {
    const { period = '30' } = req.query;

    const categories = db.prepare(`
      SELECT c.name as category,
             COALESCE(SUM(oi.total_price), 0) as revenue,
             COALESCE(SUM(oi.quantity), 0) as items_sold
      FROM categories c
      LEFT JOIN menu_items mi ON c.id = mi.category_id
      LEFT JOIN order_items oi ON mi.id = oi.menu_item_id
      LEFT JOIN orders o ON oi.order_id = o.id AND o.status != 'cancelled'
        AND o.created_at >= datetime('now', '-${parseInt(period)} days')
      GROUP BY c.id
      ORDER BY revenue DESC
    `).all();

    res.json({ categories });
  } catch (error) {
    console.error('Revenue by category error:', error);
    res.status(500).json({ error: 'Failed to fetch category revenue.' });
  }
});

module.exports = router;
