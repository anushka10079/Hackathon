const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'restaurant.db');

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db = null;
let SQL = null;

// Save database to file
function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

// Initialize database
async function initDatabase() {
  if (db) return db;
  
  SQL = await initSqlJs();
  
  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  
  // Initialize tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'owner', 'admin')),
      phone TEXT,
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL CHECK(price >= 0),
      image_url TEXT,
      is_available INTEGER DEFAULT 1,
      is_vegetarian INTEGER DEFAULT 0,
      is_vegan INTEGER DEFAULT 0,
      is_gluten_free INTEGER DEFAULT 0,
      allergens TEXT,
      spice_level INTEGER DEFAULT 0 CHECK(spice_level >= 0 AND spice_level <= 3),
      prep_time_minutes INTEGER DEFAULT 15,
      calories INTEGER,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS user_allergens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      allergens TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS customization_options (
      id TEXT PRIMARY KEY,
      menu_item_id TEXT NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('radio', 'checkbox')),
      is_required INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS customization_choices (
      id TEXT PRIMARY KEY,
      option_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price_modifier REAL DEFAULT 0,
      is_default INTEGER DEFAULT 0,
      FOREIGN KEY (option_id) REFERENCES customization_options(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled')),
      subtotal REAL NOT NULL CHECK(subtotal >= 0),
      tax REAL NOT NULL DEFAULT 0 CHECK(tax >= 0),
      delivery_fee REAL NOT NULL DEFAULT 0 CHECK(delivery_fee >= 0),
      total REAL NOT NULL CHECK(total >= 0),
      delivery_address TEXT,
      delivery_notes TEXT,
      order_type TEXT NOT NULL DEFAULT 'delivery' CHECK(order_type IN ('delivery', 'pickup')),
      estimated_time INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      menu_item_id TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1 CHECK(quantity > 0),
      unit_price REAL NOT NULL CHECK(unit_price >= 0),
      total_price REAL NOT NULL CHECK(total_price >= 0),
      special_instructions TEXT,
      customizations TEXT,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL,
      amount REAL NOT NULL CHECK(amount > 0),
      method TEXT NOT NULL CHECK(method IN ('credit_card', 'debit_card', 'paypal', 'cash')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'completed', 'failed', 'refunded')),
      transaction_id TEXT,
      card_last_four TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Item ratings table for recommendations
  db.run(`
    CREATE TABLE IF NOT EXISTS item_ratings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      menu_item_id TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      review TEXT,
      order_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL,
      UNIQUE(user_id, menu_item_id)
    )
  `);

  // Recommendation feedback table to improve suggestions
  db.run(`
    CREATE TABLE IF NOT EXISTS recommendation_feedback (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      menu_item_id TEXT NOT NULL,
      feedback_type TEXT NOT NULL CHECK(feedback_type IN ('like', 'dislike', 'not_interested', 'ordered')),
      source TEXT DEFAULT 'recommendation',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
    )
  `);

  // Create indexes
  try {
    db.run(`CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_user_allergens_user ON user_allergens(user_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_item_ratings_user ON item_ratings(user_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_item_ratings_item ON item_ratings(menu_item_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_recommendation_feedback_user ON recommendation_feedback(user_id)`);
  } catch (e) {
    // Indexes may already exist
  }
  
  saveDatabase();
  return db;
}

// Helper to get database instance
function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

// Wrapper for better-sqlite3 compatible API
const dbWrapper = {
  prepare: (sql) => {
    const database = getDb();
    return {
      run: (...params) => {
        database.run(sql, params);
        saveDatabase();
        return { changes: database.getRowsModified() };
      },
      get: (...params) => {
        const stmt = database.prepare(sql);
        stmt.bind(params);
        if (stmt.step()) {
          const row = stmt.getAsObject();
          stmt.free();
          return row;
        }
        stmt.free();
        return undefined;
      },
      all: (...params) => {
        const stmt = database.prepare(sql);
        stmt.bind(params);
        const results = [];
        while (stmt.step()) {
          results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
      }
    };
  },
  exec: (sql) => {
    const database = getDb();
    database.run(sql);
    saveDatabase();
  },
  transaction: (fn) => {
    return (...args) => {
      const database = getDb();
      let inTransaction = false;
      try {
        database.run('BEGIN TRANSACTION');
        inTransaction = true;
        const result = fn(...args);
        database.run('COMMIT');
        inTransaction = false;
        saveDatabase();
        return result;
      } catch (error) {
        if (inTransaction) {
          try {
            database.run('ROLLBACK');
          } catch (rollbackError) {
            // Ignore rollback errors
          }
        }
        throw error;
      }
    };
  }
};

module.exports = { initDatabase, getDb, dbWrapper, saveDatabase };
