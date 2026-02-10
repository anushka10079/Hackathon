const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { dbWrapper: db } = require('../db/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/recommendations
 * Get personalized recommendations for the logged-in user
 * Combines collaborative filtering, content-based filtering, and popularity
 */
router.get('/', authenticate, (req, res) => {
  try {
    const userId = req.user.id;
    const limit = Math.min(parseInt(req.query.limit) || 10, 20);
    const excludeOrdered = req.query.exclude_ordered === 'true';

    // Get user's allergens to filter out unsafe items
    const userAllergenRecord = db.prepare('SELECT allergens FROM user_allergens WHERE user_id = ?').get(userId);
    const userAllergens = userAllergenRecord ? JSON.parse(userAllergenRecord.allergens || '[]') : [];

    // Get user's order history for collaborative filtering
    const userOrders = db.prepare(`
      SELECT DISTINCT oi.menu_item_id, mi.category_id, COUNT(*) as order_count
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      JOIN menu_items mi ON oi.menu_item_id = mi.id
      WHERE o.user_id = ? AND o.status != 'cancelled'
      GROUP BY oi.menu_item_id
    `).all(userId);

    const orderedItemIds = userOrders.map(o => o.menu_item_id);
    const preferredCategories = [...new Set(userOrders.map(o => o.category_id))];

    // Get user's ratings for content-based filtering
    const userRatings = db.prepare(`
      SELECT menu_item_id, rating FROM item_ratings WHERE user_id = ?
    `).all(userId);
    
    const highRatedItems = userRatings.filter(r => r.rating >= 4).map(r => r.menu_item_id);
    const lowRatedItems = userRatings.filter(r => r.rating <= 2).map(r => r.menu_item_id);

    // Get user's feedback preferences
    const feedback = db.prepare(`
      SELECT menu_item_id, feedback_type FROM recommendation_feedback WHERE user_id = ?
    `).all(userId);
    
    const likedItems = feedback.filter(f => f.feedback_type === 'like').map(f => f.menu_item_id);
    const dislikedItems = feedback.filter(f => f.feedback_type === 'dislike' || f.feedback_type === 'not_interested').map(f => f.menu_item_id);

    // Get dietary preferences from order history
    const dietaryPrefs = db.prepare(`
      SELECT 
        SUM(CASE WHEN mi.is_vegetarian = 1 THEN 1 ELSE 0 END) as vegetarian_count,
        SUM(CASE WHEN mi.is_vegan = 1 THEN 1 ELSE 0 END) as vegan_count,
        SUM(CASE WHEN mi.is_gluten_free = 1 THEN 1 ELSE 0 END) as gluten_free_count,
        COUNT(*) as total_count
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      JOIN menu_items mi ON oi.menu_item_id = mi.id
      WHERE o.user_id = ? AND o.status != 'cancelled'
    `).get(userId);

    const prefersVegetarian = dietaryPrefs && dietaryPrefs.total_count > 0 && 
      (dietaryPrefs.vegetarian_count / dietaryPrefs.total_count) > 0.5;
    const prefersVegan = dietaryPrefs && dietaryPrefs.total_count > 0 && 
      (dietaryPrefs.vegan_count / dietaryPrefs.total_count) > 0.5;

    // Build recommendation query with scoring
    let recommendations = [];

    // 1. Content-based: Items similar to what user liked (same category, dietary match)
    if (preferredCategories.length > 0) {
      const categoryPlaceholders = preferredCategories.map(() => '?').join(',');
      const contentBased = db.prepare(`
        SELECT 
          mi.*,
          c.name as category_name,
          COALESCE(avg_rating.avg, 0) as average_rating,
          COALESCE(avg_rating.count, 0) as rating_count,
          COALESCE(order_count.count, 0) as times_ordered,
          'content_based' as recommendation_type
        FROM menu_items mi
        LEFT JOIN categories c ON mi.category_id = c.id
        LEFT JOIN (
          SELECT menu_item_id, AVG(rating) as avg, COUNT(*) as count 
          FROM item_ratings GROUP BY menu_item_id
        ) avg_rating ON mi.id = avg_rating.menu_item_id
        LEFT JOIN (
          SELECT menu_item_id, COUNT(*) as count 
          FROM order_items GROUP BY menu_item_id
        ) order_count ON mi.id = order_count.menu_item_id
        WHERE mi.is_available = 1 
        AND mi.category_id IN (${categoryPlaceholders})
        ORDER BY avg_rating.avg DESC, order_count.count DESC
        LIMIT 20
      `).all(...preferredCategories);
      
      recommendations.push(...contentBased);
    }

    // 2. Collaborative filtering: Items ordered by users with similar taste
    if (orderedItemIds.length > 0) {
      const itemPlaceholders = orderedItemIds.map(() => '?').join(',');
      const collaborative = db.prepare(`
        SELECT 
          mi.*,
          c.name as category_name,
          COALESCE(avg_rating.avg, 0) as average_rating,
          COALESCE(avg_rating.count, 0) as rating_count,
          COALESCE(order_count.count, 0) as times_ordered,
          'collaborative' as recommendation_type
        FROM menu_items mi
        LEFT JOIN categories c ON mi.category_id = c.id
        LEFT JOIN (
          SELECT menu_item_id, AVG(rating) as avg, COUNT(*) as count 
          FROM item_ratings GROUP BY menu_item_id
        ) avg_rating ON mi.id = avg_rating.menu_item_id
        LEFT JOIN (
          SELECT menu_item_id, COUNT(*) as count 
          FROM order_items GROUP BY menu_item_id
        ) order_count ON mi.id = order_count.menu_item_id
        WHERE mi.is_available = 1
        AND mi.id IN (
          SELECT DISTINCT oi2.menu_item_id 
          FROM order_items oi1
          JOIN orders o1 ON oi1.order_id = o1.id
          JOIN orders o2 ON o2.user_id = o1.user_id AND o2.user_id != ?
          JOIN order_items oi2 ON oi2.order_id = o2.id
          WHERE oi1.menu_item_id IN (${itemPlaceholders})
        )
        ORDER BY avg_rating.avg DESC, order_count.count DESC
        LIMIT 15
      `).all(userId, ...orderedItemIds);
      
      recommendations.push(...collaborative);
    }

    // 3. Popular/Trending items (fallback and diversity)
    const popular = db.prepare(`
      SELECT 
        mi.*,
        c.name as category_name,
        COALESCE(avg_rating.avg, 0) as average_rating,
        COALESCE(avg_rating.count, 0) as rating_count,
        COALESCE(order_count.count, 0) as times_ordered,
        'popular' as recommendation_type
      FROM menu_items mi
      LEFT JOIN categories c ON mi.category_id = c.id
      LEFT JOIN (
        SELECT menu_item_id, AVG(rating) as avg, COUNT(*) as count 
        FROM item_ratings GROUP BY menu_item_id
      ) avg_rating ON mi.id = avg_rating.menu_item_id
      LEFT JOIN (
        SELECT menu_item_id, COUNT(*) as count 
        FROM order_items 
        JOIN orders o ON order_items.order_id = o.id
        WHERE o.created_at > datetime('now', '-30 days')
        GROUP BY menu_item_id
      ) order_count ON mi.id = order_count.menu_item_id
      WHERE mi.is_available = 1
      ORDER BY order_count.count DESC, avg_rating.avg DESC
      LIMIT 15
    `).all();
    
    recommendations.push(...popular);

    // 4. New/Less-known items for discovery
    const newItems = db.prepare(`
      SELECT 
        mi.*,
        c.name as category_name,
        COALESCE(avg_rating.avg, 0) as average_rating,
        COALESCE(avg_rating.count, 0) as rating_count,
        0 as times_ordered,
        'discovery' as recommendation_type
      FROM menu_items mi
      LEFT JOIN categories c ON mi.category_id = c.id
      LEFT JOIN (
        SELECT menu_item_id, AVG(rating) as avg, COUNT(*) as count 
        FROM item_ratings GROUP BY menu_item_id
      ) avg_rating ON mi.id = avg_rating.menu_item_id
      LEFT JOIN (
        SELECT menu_item_id, COUNT(*) as count 
        FROM order_items GROUP BY menu_item_id
      ) order_count ON mi.id = order_count.menu_item_id
      WHERE mi.is_available = 1
      AND COALESCE(order_count.count, 0) < 5
      ORDER BY mi.created_at DESC
      LIMIT 5
    `).all();
    
    recommendations.push(...newItems);

    // Deduplicate and score recommendations
    const seen = new Set();
    const scoredRecommendations = [];

    for (const item of recommendations) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);

      // Skip items user has disliked or rated poorly
      if (dislikedItems.includes(item.id) || lowRatedItems.includes(item.id)) continue;

      // Optionally skip already ordered items
      if (excludeOrdered && orderedItemIds.includes(item.id)) continue;

      // Check allergens - skip if contains user's allergens
      const itemAllergens = item.allergens ? JSON.parse(item.allergens) : [];
      const hasAllergen = userAllergens.some(a => itemAllergens.includes(a));
      if (hasAllergen) continue;

      // Calculate recommendation score
      let score = 0;

      // Base score from average rating (0-25 points)
      score += (item.average_rating || 0) * 5;

      // Popularity score (0-20 points)
      score += Math.min(item.times_ordered || 0, 20);

      // Boost for liked items (10 points)
      if (likedItems.includes(item.id)) score += 10;

      // Boost for high-rated items (10 points)
      if (highRatedItems.includes(item.id)) score += 10;

      // Boost for preferred categories (5 points)
      if (preferredCategories.includes(item.category_id)) score += 5;

      // Dietary preference match (5 points each)
      if (prefersVegetarian && item.is_vegetarian) score += 5;
      if (prefersVegan && item.is_vegan) score += 5;

      // Recommendation type bonus
      if (item.recommendation_type === 'content_based') score += 3;
      if (item.recommendation_type === 'collaborative') score += 2;
      if (item.recommendation_type === 'discovery') score += 1; // Small boost for variety

      scoredRecommendations.push({
        ...item,
        recommendation_score: score,
        allergens: itemAllergens
      });
    }

    // Sort by score and limit
    scoredRecommendations.sort((a, b) => b.recommendation_score - a.recommendation_score);
    const finalRecommendations = scoredRecommendations.slice(0, limit);

    res.json({
      recommendations: finalRecommendations,
      meta: {
        total: finalRecommendations.length,
        has_order_history: orderedItemIds.length > 0,
        preferred_categories: preferredCategories.length
      }
    });
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: 'Failed to get recommendations.' });
  }
});

/**
 * GET /api/recommendations/popular
 * Get popular items (no auth required)
 */
router.get('/popular', (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 8, 20);
    const period = parseInt(req.query.period) || 30; // days

    const popular = db.prepare(`
      SELECT 
        mi.*,
        c.name as category_name,
        COALESCE(avg_rating.avg, 0) as average_rating,
        COALESCE(avg_rating.count, 0) as rating_count,
        COALESCE(order_count.count, 0) as times_ordered
      FROM menu_items mi
      LEFT JOIN categories c ON mi.category_id = c.id
      LEFT JOIN (
        SELECT menu_item_id, AVG(rating) as avg, COUNT(*) as count 
        FROM item_ratings GROUP BY menu_item_id
      ) avg_rating ON mi.id = avg_rating.menu_item_id
      LEFT JOIN (
        SELECT oi.menu_item_id, COUNT(*) as count 
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        WHERE o.created_at > datetime('now', '-' || ? || ' days')
        AND o.status != 'cancelled'
        GROUP BY oi.menu_item_id
      ) order_count ON mi.id = order_count.menu_item_id
      WHERE mi.is_available = 1
      ORDER BY order_count.count DESC, avg_rating.avg DESC
      LIMIT ?
    `).all(period, limit);

    // Parse allergens
    const items = popular.map(item => ({
      ...item,
      allergens: item.allergens ? JSON.parse(item.allergens) : []
    }));

    res.json({ items });
  } catch (error) {
    console.error('Popular items error:', error);
    res.status(500).json({ error: 'Failed to get popular items.' });
  }
});

/**
 * GET /api/recommendations/trending
 * Get trending items (recently popular)
 */
router.get('/trending', (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 6, 15);

    // Items with increasing orders in the last 7 days vs previous 7 days
    const trending = db.prepare(`
      SELECT 
        mi.*,
        c.name as category_name,
        COALESCE(avg_rating.avg, 0) as average_rating,
        COALESCE(recent.count, 0) as recent_orders,
        COALESCE(older.count, 0) as older_orders
      FROM menu_items mi
      LEFT JOIN categories c ON mi.category_id = c.id
      LEFT JOIN (
        SELECT menu_item_id, AVG(rating) as avg FROM item_ratings GROUP BY menu_item_id
      ) avg_rating ON mi.id = avg_rating.menu_item_id
      LEFT JOIN (
        SELECT oi.menu_item_id, COUNT(*) as count 
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        WHERE o.created_at > datetime('now', '-7 days')
        GROUP BY oi.menu_item_id
      ) recent ON mi.id = recent.menu_item_id
      LEFT JOIN (
        SELECT oi.menu_item_id, COUNT(*) as count 
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        WHERE o.created_at BETWEEN datetime('now', '-14 days') AND datetime('now', '-7 days')
        GROUP BY oi.menu_item_id
      ) older ON mi.id = older.menu_item_id
      WHERE mi.is_available = 1
      ORDER BY (COALESCE(recent.count, 0) - COALESCE(older.count, 0)) DESC, recent.count DESC
      LIMIT ?
    `).all(limit);

    const items = trending.map(item => ({
      ...item,
      allergens: item.allergens ? JSON.parse(item.allergens) : [],
      trend_score: (item.recent_orders || 0) - (item.older_orders || 0)
    }));

    res.json({ items });
  } catch (error) {
    console.error('Trending items error:', error);
    res.status(500).json({ error: 'Failed to get trending items.' });
  }
});

/**
 * POST /api/recommendations/feedback
 * Submit feedback on a recommendation
 */
router.post('/feedback', authenticate, (req, res) => {
  try {
    const { menu_item_id, feedback_type, source = 'recommendation' } = req.body;
    const userId = req.user.id;

    if (!menu_item_id || !feedback_type) {
      return res.status(400).json({ error: 'menu_item_id and feedback_type are required.' });
    }

    const validTypes = ['like', 'dislike', 'not_interested', 'ordered'];
    if (!validTypes.includes(feedback_type)) {
      return res.status(400).json({ error: `feedback_type must be one of: ${validTypes.join(', ')}` });
    }

    // Check if item exists
    const item = db.prepare('SELECT id FROM menu_items WHERE id = ?').get(menu_item_id);
    if (!item) {
      return res.status(404).json({ error: 'Menu item not found.' });
    }

    // Check for existing feedback (to update or create)
    const existing = db.prepare(
      'SELECT id FROM recommendation_feedback WHERE user_id = ? AND menu_item_id = ?'
    ).get(userId, menu_item_id);

    if (existing) {
      db.prepare(
        'UPDATE recommendation_feedback SET feedback_type = ?, source = ?, created_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(feedback_type, source, existing.id);
    } else {
      const id = uuidv4();
      db.prepare(
        'INSERT INTO recommendation_feedback (id, user_id, menu_item_id, feedback_type, source) VALUES (?, ?, ?, ?, ?)'
      ).run(id, userId, menu_item_id, feedback_type, source);
    }

    res.json({ message: 'Feedback recorded successfully.' });
  } catch (error) {
    console.error('Feedback error:', error);
    res.status(500).json({ error: 'Failed to record feedback.' });
  }
});

/**
 * POST /api/recommendations/rate
 * Rate a menu item
 */
router.post('/rate', authenticate, (req, res) => {
  try {
    const { menu_item_id, rating, review, order_id } = req.body;
    const userId = req.user.id;

    if (!menu_item_id || !rating) {
      return res.status(400).json({ error: 'menu_item_id and rating are required.' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    // Check if item exists
    const item = db.prepare('SELECT id FROM menu_items WHERE id = ?').get(menu_item_id);
    if (!item) {
      return res.status(404).json({ error: 'Menu item not found.' });
    }

    // If order_id provided, verify user ordered this item
    if (order_id) {
      const orderItem = db.prepare(`
        SELECT oi.id FROM order_items oi
        JOIN orders o ON oi.order_id = o.id
        WHERE o.id = ? AND o.user_id = ? AND oi.menu_item_id = ?
      `).get(order_id, userId, menu_item_id);
      
      if (!orderItem) {
        return res.status(400).json({ error: 'You can only rate items you have ordered.' });
      }
    }

    // Upsert rating
    const existing = db.prepare(
      'SELECT id FROM item_ratings WHERE user_id = ? AND menu_item_id = ?'
    ).get(userId, menu_item_id);

    if (existing) {
      db.prepare(
        'UPDATE item_ratings SET rating = ?, review = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(rating, review || null, existing.id);
    } else {
      const id = uuidv4();
      db.prepare(
        'INSERT INTO item_ratings (id, user_id, menu_item_id, rating, review, order_id) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(id, userId, menu_item_id, rating, review || null, order_id || null);
    }

    // Get updated average rating
    const avgRating = db.prepare(
      'SELECT AVG(rating) as avg, COUNT(*) as count FROM item_ratings WHERE menu_item_id = ?'
    ).get(menu_item_id);

    res.json({ 
      message: 'Rating saved successfully.',
      average_rating: avgRating.avg,
      rating_count: avgRating.count
    });
  } catch (error) {
    console.error('Rating error:', error);
    res.status(500).json({ error: 'Failed to save rating.' });
  }
});

/**
 * GET /api/recommendations/ratings/:itemId
 * Get ratings for a specific item
 */
router.get('/ratings/:itemId', (req, res) => {
  try {
    const { itemId } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);

    const ratings = db.prepare(`
      SELECT ir.*, u.name as user_name
      FROM item_ratings ir
      JOIN users u ON ir.user_id = u.id
      WHERE ir.menu_item_id = ?
      ORDER BY ir.created_at DESC
      LIMIT ?
    `).all(itemId, limit);

    const stats = db.prepare(`
      SELECT 
        AVG(rating) as average,
        COUNT(*) as total,
        SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as five_star,
        SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as four_star,
        SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as three_star,
        SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as two_star,
        SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as one_star
      FROM item_ratings WHERE menu_item_id = ?
    `).get(itemId);

    res.json({ ratings, stats });
  } catch (error) {
    console.error('Get ratings error:', error);
    res.status(500).json({ error: 'Failed to get ratings.' });
  }
});

/**
 * GET /api/recommendations/user-ratings
 * Get current user's ratings
 */
router.get('/user-ratings', authenticate, (req, res) => {
  try {
    const ratings = db.prepare(`
      SELECT ir.*, mi.name as item_name, mi.image_url
      FROM item_ratings ir
      JOIN menu_items mi ON ir.menu_item_id = mi.id
      WHERE ir.user_id = ?
      ORDER BY ir.updated_at DESC
    `).all(req.user.id);

    res.json({ ratings });
  } catch (error) {
    console.error('Get user ratings error:', error);
    res.status(500).json({ error: 'Failed to get user ratings.' });
  }
});

module.exports = router;
