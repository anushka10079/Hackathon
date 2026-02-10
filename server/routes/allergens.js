const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { dbWrapper: db } = require('../db/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

/**
 * FDA Major Food Allergens (Big 9)
 * Reference: https://www.fda.gov/food/food-allergies/food-allergen-labeling-and-consumer-protection-act-2004-falcpa
 */
const ALLERGEN_LIST = [
  { id: 'milk', name: 'Milk', description: 'Includes dairy products like cheese, butter, yogurt' },
  { id: 'eggs', name: 'Eggs', description: 'Includes products containing eggs' },
  { id: 'fish', name: 'Fish', description: 'Includes all fish species (salmon, tuna, cod, etc.)' },
  { id: 'shellfish', name: 'Shellfish', description: 'Includes shrimp, crab, lobster, and other crustaceans' },
  { id: 'tree_nuts', name: 'Tree Nuts', description: 'Includes almonds, walnuts, cashews, pecans, etc.' },
  { id: 'peanuts', name: 'Peanuts', description: 'Ground nuts/peanuts and peanut products' },
  { id: 'wheat', name: 'Wheat', description: 'Includes bread, pasta, flour-based products' },
  { id: 'soybeans', name: 'Soybeans', description: 'Includes soy sauce, tofu, soy-based products' },
  { id: 'sesame', name: 'Sesame', description: 'Includes sesame seeds, sesame oil, tahini' }
];

/**
 * GET /api/allergens
 * Get the list of all recognized allergens
 */
router.get('/', (req, res) => {
  res.json({
    allergens: ALLERGEN_LIST,
    resources: {
      fda: 'https://www.fda.gov/food/food-allergies/food-allergen-labeling-and-consumer-protection-act-2004-falcpa',
      fsa: 'https://www.food.gov.uk/safety-hygiene/food-allergy-and-intolerance'
    }
  });
});

/**
 * GET /api/allergens/user
 * Get the current user's allergen preferences
 */
router.get('/user', authenticate, (req, res) => {
  try {
    const userAllergens = db.prepare(
      'SELECT * FROM user_allergens WHERE user_id = ?'
    ).get(req.user.id);

    if (!userAllergens) {
      return res.json({
        userAllergens: [],
        hasSetAllergens: false
      });
    }

    res.json({
      userAllergens: JSON.parse(userAllergens.allergens || '[]'),
      hasSetAllergens: true,
      updatedAt: userAllergens.updated_at
    });
  } catch (error) {
    console.error('Get user allergens error:', error);
    res.status(500).json({ error: 'Failed to fetch allergen preferences.' });
  }
});

/**
 * POST /api/allergens/user
 * Set or update the user's allergen preferences
 */
router.post('/user', authenticate, (req, res) => {
  try {
    const { allergens } = req.body;

    // Validate allergens array
    if (!Array.isArray(allergens)) {
      return res.status(400).json({ error: 'Allergens must be an array.' });
    }

    // Validate each allergen ID
    const validAllergenIds = ALLERGEN_LIST.map(a => a.id);
    const invalidAllergens = allergens.filter(a => !validAllergenIds.includes(a));
    if (invalidAllergens.length > 0) {
      return res.status(400).json({
        error: `Invalid allergen IDs: ${invalidAllergens.join(', ')}`,
        validAllergens: validAllergenIds
      });
    }

    // Check if user already has allergen preferences
    const existing = db.prepare(
      'SELECT id FROM user_allergens WHERE user_id = ?'
    ).get(req.user.id);

    if (existing) {
      // Update existing record
      db.prepare(
        'UPDATE user_allergens SET allergens = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?'
      ).run(JSON.stringify(allergens), req.user.id);
    } else {
      // Create new record
      db.prepare(
        'INSERT INTO user_allergens (id, user_id, allergens) VALUES (?, ?, ?)'
      ).run(uuidv4(), req.user.id, JSON.stringify(allergens));
    }

    res.json({
      message: 'Allergen preferences updated successfully.',
      userAllergens: allergens
    });
  } catch (error) {
    console.error('Update user allergens error:', error);
    res.status(500).json({ error: 'Failed to update allergen preferences.' });
  }
});

/**
 * DELETE /api/allergens/user
 * Clear user's allergen preferences
 */
router.delete('/user', authenticate, (req, res) => {
  try {
    db.prepare('DELETE FROM user_allergens WHERE user_id = ?').run(req.user.id);
    res.json({ message: 'Allergen preferences cleared.' });
  } catch (error) {
    console.error('Delete user allergens error:', error);
    res.status(500).json({ error: 'Failed to clear allergen preferences.' });
  }
});

/**
 * GET /api/allergens/menu
 * Get menu items filtered by user's allergens (excludes items with user's allergens)
 */
router.get('/menu', authenticate, (req, res) => {
  try {
    // Get user's allergens
    const userAllergenRecord = db.prepare(
      'SELECT allergens FROM user_allergens WHERE user_id = ?'
    ).get(req.user.id);

    const userAllergens = userAllergenRecord 
      ? JSON.parse(userAllergenRecord.allergens || '[]') 
      : [];

    // Get all available menu items
    const allItems = db.prepare(`
      SELECT mi.*, c.name as category_name 
      FROM menu_items mi 
      JOIN categories c ON mi.category_id = c.id 
      WHERE mi.is_available = 1 AND c.is_active = 1
      ORDER BY c.sort_order, mi.sort_order, mi.name
    `).all();

    // Filter and categorize items
    const safeItems = [];
    const unsafeItems = [];

    for (const item of allItems) {
      const itemAllergens = JSON.parse(item.allergens || '[]');
      const conflictingAllergens = itemAllergens.filter(a => userAllergens.includes(a));

      const itemWithAllergenInfo = {
        ...item,
        allergens: itemAllergens,
        conflictingAllergens,
        isSafe: conflictingAllergens.length === 0
      };

      if (conflictingAllergens.length === 0) {
        safeItems.push(itemWithAllergenInfo);
      } else {
        unsafeItems.push(itemWithAllergenInfo);
      }
    }

    res.json({
      userAllergens,
      safeItems,
      unsafeItems,
      totalItems: allItems.length,
      safeCount: safeItems.length,
      unsafeCount: unsafeItems.length
    });
  } catch (error) {
    console.error('Filter menu by allergens error:', error);
    res.status(500).json({ error: 'Failed to filter menu items.' });
  }
});

/**
 * GET /api/allergens/check/:itemId
 * Check if a specific menu item contains user's allergens
 */
router.get('/check/:itemId', authenticate, (req, res) => {
  try {
    const item = db.prepare(
      'SELECT id, name, allergens FROM menu_items WHERE id = ?'
    ).get(req.params.itemId);

    if (!item) {
      return res.status(404).json({ error: 'Menu item not found.' });
    }

    // Get user's allergens
    const userAllergenRecord = db.prepare(
      'SELECT allergens FROM user_allergens WHERE user_id = ?'
    ).get(req.user.id);

    const userAllergens = userAllergenRecord 
      ? JSON.parse(userAllergenRecord.allergens || '[]') 
      : [];

    const itemAllergens = JSON.parse(item.allergens || '[]');
    const conflictingAllergens = itemAllergens.filter(a => userAllergens.includes(a));

    // Get alternative suggestions if item has conflicts
    let alternatives = [];
    if (conflictingAllergens.length > 0) {
      // Find items in the same category without the conflicting allergens
      const categoryItem = db.prepare(
        'SELECT category_id FROM menu_items WHERE id = ?'
      ).get(req.params.itemId);

      if (categoryItem) {
        const allCategoryItems = db.prepare(`
          SELECT id, name, price, description, allergens 
          FROM menu_items 
          WHERE category_id = ? AND id != ? AND is_available = 1
        `).all(categoryItem.category_id, req.params.itemId);

        alternatives = allCategoryItems.filter(altItem => {
          const altAllergens = JSON.parse(altItem.allergens || '[]');
          return !altAllergens.some(a => userAllergens.includes(a));
        }).slice(0, 3); // Limit to 3 alternatives
      }
    }

    res.json({
      item: {
        id: item.id,
        name: item.name,
        allergens: itemAllergens
      },
      userAllergens,
      conflictingAllergens,
      isSafe: conflictingAllergens.length === 0,
      warning: conflictingAllergens.length > 0 
        ? `⚠️ This item contains allergens you've listed: ${conflictingAllergens.join(', ')}` 
        : null,
      alternatives
    });
  } catch (error) {
    console.error('Check item allergens error:', error);
    res.status(500).json({ error: 'Failed to check item allergens.' });
  }
});

module.exports = router;
