const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { dbWrapper: db } = require('../db/database');
const { authenticate, authorize } = require('../middleware/auth');
const { menuItemRules, categoryRules, idParam, validate } = require('../middleware/validators');

const router = express.Router();

// ==================== CATEGORIES ====================

/**
 * GET /api/menu/categories
 * Get all active categories
 */
router.get('/categories', (req, res) => {
  try {
    const categories = db.prepare(
      'SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order, name'
    ).all();
    res.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories.' });
  }
});

/**
 * POST /api/menu/categories
 * Create a new category (owner/admin only)
 */
router.post('/categories', authenticate, authorize('owner', 'admin'), categoryRules, validate, (req, res) => {
  try {
    const { name, description, image_url, sort_order } = req.body;
    const id = uuidv4();

    db.prepare(
      'INSERT INTO categories (id, name, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?)'
    ).run(id, name, description || null, image_url || null, sort_order || 0);

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
    res.status(201).json({ message: 'Category created', category });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

/**
 * PUT /api/menu/categories/:id
 * Update a category (owner/admin only)
 */
router.put('/categories/:id', authenticate, authorize('owner', 'admin'), idParam, validate, (req, res) => {
  try {
    const { name, description, image_url, sort_order, is_active } = req.body;

    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Category not found.' });
    }

    db.prepare(
      `UPDATE categories SET 
        name = COALESCE(?, name), 
        description = COALESCE(?, description), 
        image_url = COALESCE(?, image_url), 
        sort_order = COALESCE(?, sort_order),
        is_active = COALESCE(?, is_active)
      WHERE id = ?`
    ).run(
      name || null, description !== undefined ? description : null,
      image_url !== undefined ? image_url : null,
      sort_order !== undefined ? sort_order : null,
      is_active !== undefined ? (is_active ? 1 : 0) : null,
      req.params.id
    );

    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    res.json({ message: 'Category updated', category });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ error: 'Failed to update category.' });
  }
});

/**
 * DELETE /api/menu/categories/:id
 * Delete a category (owner/admin only)
 */
router.delete('/categories/:id', authenticate, authorize('owner', 'admin'), idParam, validate, (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Category not found.' });
    }

    db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    res.json({ message: 'Category deleted' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Failed to delete category.' });
  }
});

// ==================== MENU ITEMS ====================

/**
 * GET /api/menu/items
 * Get all available menu items with optional filtering
 */
router.get('/items', (req, res) => {
  try {
    const { category_id, vegetarian, vegan, gluten_free, search } = req.query;

    let query = `
      SELECT mi.*, c.name as category_name 
      FROM menu_items mi 
      JOIN categories c ON mi.category_id = c.id 
      WHERE mi.is_available = 1 AND c.is_active = 1
    `;
    const params = [];

    if (category_id) {
      query += ' AND mi.category_id = ?';
      params.push(category_id);
    }
    if (vegetarian === 'true') {
      query += ' AND mi.is_vegetarian = 1';
    }
    if (vegan === 'true') {
      query += ' AND mi.is_vegan = 1';
    }
    if (gluten_free === 'true') {
      query += ' AND mi.is_gluten_free = 1';
    }
    if (search) {
      query += ' AND (mi.name LIKE ? OR mi.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY c.sort_order, mi.sort_order, mi.name';

    const items = db.prepare(query).all(...params);

    // Get customization options for each item
    const itemsWithOptions = items.map(item => {
      const options = db.prepare(
        'SELECT * FROM customization_options WHERE menu_item_id = ?'
      ).all(item.id);

      const optionsWithChoices = options.map(option => {
        const choices = db.prepare(
          'SELECT * FROM customization_choices WHERE option_id = ?'
        ).all(option.id);
        return { ...option, choices };
      });

      return { ...item, customizations: optionsWithChoices };
    });

    res.json({ items: itemsWithOptions });
  } catch (error) {
    console.error('Get items error:', error);
    res.status(500).json({ error: 'Failed to fetch menu items.' });
  }
});

/**
 * GET /api/menu/items/all
 * Get all menu items including unavailable (owner/admin only)
 */
router.get('/items/all', authenticate, authorize('owner', 'admin'), (req, res) => {
  try {
    const items = db.prepare(`
      SELECT mi.*, c.name as category_name 
      FROM menu_items mi 
      JOIN categories c ON mi.category_id = c.id 
      ORDER BY c.sort_order, mi.sort_order, mi.name
    `).all();

    res.json({ items });
  } catch (error) {
    console.error('Get all items error:', error);
    res.status(500).json({ error: 'Failed to fetch menu items.' });
  }
});

/**
 * GET /api/menu/items/:id
 * Get a single menu item with details
 */
router.get('/items/:id', idParam, validate, (req, res) => {
  try {
    const item = db.prepare(`
      SELECT mi.*, c.name as category_name 
      FROM menu_items mi 
      JOIN categories c ON mi.category_id = c.id 
      WHERE mi.id = ?
    `).get(req.params.id);

    if (!item) {
      return res.status(404).json({ error: 'Menu item not found.' });
    }

    // Get customization options
    const options = db.prepare(
      'SELECT * FROM customization_options WHERE menu_item_id = ?'
    ).all(item.id);

    const optionsWithChoices = options.map(option => {
      const choices = db.prepare(
        'SELECT * FROM customization_choices WHERE option_id = ?'
      ).all(option.id);
      return { ...option, choices };
    });

    res.json({ item: { ...item, customizations: optionsWithChoices } });
  } catch (error) {
    console.error('Get item error:', error);
    res.status(500).json({ error: 'Failed to fetch menu item.' });
  }
});

/**
 * POST /api/menu/items
 * Create a new menu item (owner/admin only)
 */
router.post('/items', authenticate, authorize('owner', 'admin'), menuItemRules, validate, (req, res) => {
  try {
    const {
      name, description, price, category_id, image_url,
      is_vegetarian, is_vegan, is_gluten_free, spice_level,
      prep_time_minutes, calories, sort_order, customizations
    } = req.body;

    // Verify category exists
    const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id);
    if (!category) {
      return res.status(400).json({ error: 'Category not found.' });
    }

    const id = uuidv4();

    db.prepare(
      `INSERT INTO menu_items (id, category_id, name, description, price, image_url, 
        is_vegetarian, is_vegan, is_gluten_free, spice_level, prep_time_minutes, calories, sort_order) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id, category_id, name, description || null, price, image_url || null,
      is_vegetarian ? 1 : 0, is_vegan ? 1 : 0, is_gluten_free ? 1 : 0,
      spice_level || 0, prep_time_minutes || 15, calories || null, sort_order || 0
    );

    // Add customization options if provided
    if (customizations && Array.isArray(customizations)) {
      for (const option of customizations) {
        const optionId = uuidv4();
        db.prepare(
          'INSERT INTO customization_options (id, menu_item_id, name, type, is_required) VALUES (?, ?, ?, ?, ?)'
        ).run(optionId, id, option.name, option.type || 'radio', option.is_required ? 1 : 0);

        if (option.choices && Array.isArray(option.choices)) {
          for (const choice of option.choices) {
            db.prepare(
              'INSERT INTO customization_choices (id, option_id, name, price_modifier, is_default) VALUES (?, ?, ?, ?, ?)'
            ).run(uuidv4(), optionId, choice.name, choice.price_modifier || 0, choice.is_default ? 1 : 0);
          }
        }
      }
    }

    const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id);
    res.status(201).json({ message: 'Menu item created', item });
  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({ error: 'Failed to create menu item.' });
  }
});

/**
 * PUT /api/menu/items/:id
 * Update a menu item (owner/admin only)
 */
router.put('/items/:id', authenticate, authorize('owner', 'admin'), idParam, validate, (req, res) => {
  try {
    const {
      name, description, price, category_id, image_url, is_available,
      is_vegetarian, is_vegan, is_gluten_free, spice_level,
      prep_time_minutes, calories, sort_order
    } = req.body;

    const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Menu item not found.' });
    }

    db.prepare(
      `UPDATE menu_items SET 
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        price = COALESCE(?, price),
        category_id = COALESCE(?, category_id),
        image_url = COALESCE(?, image_url),
        is_available = COALESCE(?, is_available),
        is_vegetarian = COALESCE(?, is_vegetarian),
        is_vegan = COALESCE(?, is_vegan),
        is_gluten_free = COALESCE(?, is_gluten_free),
        spice_level = COALESCE(?, spice_level),
        prep_time_minutes = COALESCE(?, prep_time_minutes),
        calories = COALESCE(?, calories),
        sort_order = COALESCE(?, sort_order),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`
    ).run(
      name || null, description !== undefined ? description : null,
      price !== undefined ? price : null, category_id || null,
      image_url !== undefined ? image_url : null,
      is_available !== undefined ? (is_available ? 1 : 0) : null,
      is_vegetarian !== undefined ? (is_vegetarian ? 1 : 0) : null,
      is_vegan !== undefined ? (is_vegan ? 1 : 0) : null,
      is_gluten_free !== undefined ? (is_gluten_free ? 1 : 0) : null,
      spice_level !== undefined ? spice_level : null,
      prep_time_minutes !== undefined ? prep_time_minutes : null,
      calories !== undefined ? calories : null,
      sort_order !== undefined ? sort_order : null,
      req.params.id
    );

    const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
    res.json({ message: 'Menu item updated', item });
  } catch (error) {
    console.error('Update item error:', error);
    res.status(500).json({ error: 'Failed to update menu item.' });
  }
});

/**
 * DELETE /api/menu/items/:id
 * Delete a menu item (owner/admin only)
 */
router.delete('/items/:id', authenticate, authorize('owner', 'admin'), idParam, validate, (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Menu item not found.' });
    }

    db.prepare('DELETE FROM menu_items WHERE id = ?').run(req.params.id);
    res.json({ message: 'Menu item deleted' });
  } catch (error) {
    console.error('Delete item error:', error);
    res.status(500).json({ error: 'Failed to delete menu item.' });
  }
});

module.exports = router;
