/**
 * Database Seeder
 * Populates the database with sample data for development and testing
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { initDatabase, dbWrapper: db, saveDatabase } = require('./db/database');

async function seed() {
  console.log('🌱 Initializing database...\n');
  
  // Initialize database first
  await initDatabase();
  
  console.log('🌱 Seeding database...\n');

  // Clear existing data
  db.exec(`
    DELETE FROM payments;
    DELETE FROM order_items;
    DELETE FROM orders;
    DELETE FROM customization_choices;
    DELETE FROM customization_options;
    DELETE FROM menu_items;
    DELETE FROM categories;
    DELETE FROM users;
  `);

  // Create users
  const salt = await bcrypt.genSalt(12);
  
  const users = [
    { id: uuidv4(), email: 'owner@justintime.com', password: await bcrypt.hash('Owner123!', salt), name: 'Restaurant Owner', role: 'owner' },
    { id: uuidv4(), email: 'customer@example.com', password: await bcrypt.hash('Customer123!', salt), name: 'John Doe', role: 'customer', phone: '555-0123', address: '123 Main St, City, State 12345' },
    { id: uuidv4(), email: 'jane@example.com', password: await bcrypt.hash('Jane1234!', salt), name: 'Jane Smith', role: 'customer', phone: '555-0456', address: '456 Oak Ave, City, State 12345' },
  ];

  const insertUser = db.prepare(
    'INSERT INTO users (id, email, password, name, role, phone, address) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  for (const user of users) {
    insertUser.run(user.id, user.email, user.password, user.name, user.role, user.phone || null, user.address || null);
  }
  console.log(`✓ Created ${users.length} users`);

  // Create categories
  const categories = [
    { id: uuidv4(), name: 'Appetizers', description: 'Start your meal right', sort_order: 1 },
    { id: uuidv4(), name: 'Main Courses', description: 'Hearty main dishes', sort_order: 2 },
    { id: uuidv4(), name: 'Pizzas', description: 'Fresh baked pizzas', sort_order: 3 },
    { id: uuidv4(), name: 'Burgers', description: 'Juicy gourmet burgers', sort_order: 4 },
    { id: uuidv4(), name: 'Salads', description: 'Fresh and healthy options', sort_order: 5 },
    { id: uuidv4(), name: 'Desserts', description: 'Sweet endings', sort_order: 6 },
    { id: uuidv4(), name: 'Beverages', description: 'Drinks and refreshments', sort_order: 7 },
  ];

  const insertCategory = db.prepare(
    'INSERT INTO categories (id, name, description, sort_order) VALUES (?, ?, ?, ?)'
  );

  for (const cat of categories) {
    insertCategory.run(cat.id, cat.name, cat.description, cat.sort_order);
  }
  console.log(`✓ Created ${categories.length} categories`);

  // FDA Major Food Allergens (Big 9):
  // milk, eggs, fish, shellfish, tree_nuts, peanuts, wheat, soybeans, sesame
  
  // Create menu items with allergen information
  const menuItems = [
    // Appetizers
    { category: 'Appetizers', name: 'Garlic Bread', description: 'Crispy bread with garlic butter and herbs', price: 5.99, is_vegetarian: 1, prep_time: 10, calories: 220, allergens: ['wheat', 'milk'] },
    { category: 'Appetizers', name: 'Mozzarella Sticks', description: 'Golden fried mozzarella with marinara sauce', price: 8.99, is_vegetarian: 1, prep_time: 12, calories: 450, allergens: ['milk', 'wheat', 'eggs'] },
    { category: 'Appetizers', name: 'Chicken Wings', description: 'Crispy wings with your choice of sauce', price: 12.99, spice_level: 2, prep_time: 15, calories: 580, allergens: ['soybeans'] },
    { category: 'Appetizers', name: 'Bruschetta', description: 'Toasted bread with fresh tomatoes, basil, and olive oil', price: 7.99, is_vegetarian: 1, is_vegan: 1, prep_time: 10, calories: 180, allergens: ['wheat'] },

    // Main Courses
    { category: 'Main Courses', name: 'Grilled Salmon', description: 'Fresh Atlantic salmon with lemon herb butter, served with vegetables', price: 24.99, is_gluten_free: 1, prep_time: 20, calories: 520, allergens: ['fish', 'milk'] },
    { category: 'Main Courses', name: 'Chicken Parmesan', description: 'Breaded chicken breast with marinara and melted mozzarella', price: 18.99, prep_time: 25, calories: 680, allergens: ['wheat', 'milk', 'eggs'] },
    { category: 'Main Courses', name: 'Ribeye Steak', description: '12oz premium ribeye cooked to perfection', price: 32.99, is_gluten_free: 1, prep_time: 25, calories: 750, allergens: [] },
    { category: 'Main Courses', name: 'Vegetable Stir Fry', description: 'Fresh vegetables in savory sauce with rice', price: 14.99, is_vegetarian: 1, is_vegan: 1, prep_time: 15, calories: 380, allergens: ['soybeans', 'sesame'] },

    // Pizzas
    { category: 'Pizzas', name: 'Margherita Pizza', description: 'Classic tomato sauce, fresh mozzarella, and basil', price: 14.99, is_vegetarian: 1, prep_time: 18, calories: 820, allergens: ['wheat', 'milk'] },
    { category: 'Pizzas', name: 'Pepperoni Pizza', description: 'Loaded with premium pepperoni and cheese', price: 16.99, prep_time: 18, calories: 950, allergens: ['wheat', 'milk'] },
    { category: 'Pizzas', name: 'BBQ Chicken Pizza', description: 'Grilled chicken, BBQ sauce, red onions, and cilantro', price: 18.99, prep_time: 20, calories: 880, allergens: ['wheat', 'milk'] },
    { category: 'Pizzas', name: 'Veggie Supreme', description: 'Bell peppers, mushrooms, olives, onions, and tomatoes', price: 17.99, is_vegetarian: 1, prep_time: 18, calories: 780, allergens: ['wheat', 'milk'] },

    // Burgers
    { category: 'Burgers', name: 'Classic Cheeseburger', description: 'Angus beef with cheddar, lettuce, tomato, and special sauce', price: 13.99, prep_time: 15, calories: 720, allergens: ['wheat', 'milk', 'eggs', 'sesame'] },
    { category: 'Burgers', name: 'Bacon BBQ Burger', description: 'Topped with crispy bacon, cheddar, and smoky BBQ sauce', price: 15.99, prep_time: 15, calories: 850, allergens: ['wheat', 'milk', 'sesame'] },
    { category: 'Burgers', name: 'Veggie Burger', description: 'House-made veggie patty with avocado and chipotle mayo', price: 12.99, is_vegetarian: 1, prep_time: 15, calories: 520, allergens: ['wheat', 'eggs', 'soybeans', 'sesame'] },
    { category: 'Burgers', name: 'Spicy Jalapeño Burger', description: 'Pepper jack cheese, jalapeños, and sriracha mayo', price: 14.99, spice_level: 3, prep_time: 15, calories: 780, allergens: ['wheat', 'milk', 'eggs', 'sesame'] },

    // Salads
    { category: 'Salads', name: 'Caesar Salad', description: 'Romaine, parmesan, croutons, and creamy Caesar dressing', price: 10.99, is_vegetarian: 1, prep_time: 8, calories: 350, allergens: ['wheat', 'milk', 'eggs', 'fish'] },
    { category: 'Salads', name: 'Greek Salad', description: 'Cucumber, tomatoes, olives, feta, and oregano vinaigrette', price: 11.99, is_vegetarian: 1, is_gluten_free: 1, prep_time: 8, calories: 320, allergens: ['milk'] },
    { category: 'Salads', name: 'Grilled Chicken Salad', description: 'Mixed greens with grilled chicken, avocado, and balsamic', price: 14.99, is_gluten_free: 1, prep_time: 12, calories: 420, allergens: [] },

    // Desserts
    { category: 'Desserts', name: 'Chocolate Lava Cake', description: 'Warm chocolate cake with molten center and vanilla ice cream', price: 8.99, is_vegetarian: 1, prep_time: 12, calories: 580, allergens: ['wheat', 'milk', 'eggs'] },
    { category: 'Desserts', name: 'New York Cheesecake', description: 'Creamy cheesecake with berry compote', price: 7.99, is_vegetarian: 1, prep_time: 5, calories: 450, allergens: ['wheat', 'milk', 'eggs'] },
    { category: 'Desserts', name: 'Tiramisu', description: 'Classic Italian coffee-flavored dessert', price: 8.99, is_vegetarian: 1, prep_time: 5, calories: 380, allergens: ['wheat', 'milk', 'eggs'] },

    // Beverages
    { category: 'Beverages', name: 'Fresh Lemonade', description: 'House-made with fresh lemons', price: 3.99, is_vegetarian: 1, is_vegan: 1, is_gluten_free: 1, prep_time: 3, calories: 120, allergens: [] },
    { category: 'Beverages', name: 'Iced Tea', description: 'Freshly brewed, sweetened or unsweetened', price: 2.99, is_vegetarian: 1, is_vegan: 1, is_gluten_free: 1, prep_time: 2, calories: 80, allergens: [] },
    { category: 'Beverages', name: 'Soft Drinks', description: 'Coca-Cola, Sprite, or Fanta', price: 2.49, is_vegetarian: 1, is_vegan: 1, is_gluten_free: 1, prep_time: 1, calories: 150, allergens: [] },
    { category: 'Beverages', name: 'Coffee', description: 'Freshly brewed premium coffee', price: 3.49, is_vegetarian: 1, is_vegan: 1, is_gluten_free: 1, prep_time: 3, calories: 5, allergens: [] },
  ];

  const insertMenuItem = db.prepare(
    `INSERT INTO menu_items (id, category_id, name, description, price, is_vegetarian, is_vegan, is_gluten_free, allergens, spice_level, prep_time_minutes, calories) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const categoryMap = {};
  categories.forEach(c => categoryMap[c.name] = c.id);

  const menuItemIds = {};
  for (const item of menuItems) {
    const id = uuidv4();
    menuItemIds[item.name] = id;
    insertMenuItem.run(
      id, categoryMap[item.category], item.name, item.description, item.price,
      item.is_vegetarian || 0, item.is_vegan || 0, item.is_gluten_free || 0,
      JSON.stringify(item.allergens || []),
      item.spice_level || 0, item.prep_time || 15, item.calories || null
    );
  }
  console.log(`✓ Created ${menuItems.length} menu items`);

  // Add customization options for some items
  const customizations = [
    {
      menuItem: 'Chicken Wings',
      options: [
        { name: 'Sauce', type: 'radio', is_required: 1, choices: [
          { name: 'Buffalo', price: 0, is_default: 1 },
          { name: 'BBQ', price: 0 },
          { name: 'Garlic Parmesan', price: 0 },
          { name: 'Honey Sriracha', price: 0.50 }
        ]}
      ]
    },
    {
      menuItem: 'Classic Cheeseburger',
      options: [
        { name: 'Temperature', type: 'radio', is_required: 1, choices: [
          { name: 'Medium Rare', price: 0 },
          { name: 'Medium', price: 0, is_default: 1 },
          { name: 'Medium Well', price: 0 },
          { name: 'Well Done', price: 0 }
        ]},
        { name: 'Add-ons', type: 'checkbox', is_required: 0, choices: [
          { name: 'Extra Cheese', price: 1.00 },
          { name: 'Bacon', price: 2.00 },
          { name: 'Avocado', price: 1.50 },
          { name: 'Fried Egg', price: 1.50 }
        ]}
      ]
    },
    {
      menuItem: 'Ribeye Steak',
      options: [
        { name: 'Temperature', type: 'radio', is_required: 1, choices: [
          { name: 'Rare', price: 0 },
          { name: 'Medium Rare', price: 0, is_default: 1 },
          { name: 'Medium', price: 0 },
          { name: 'Medium Well', price: 0 },
          { name: 'Well Done', price: 0 }
        ]},
        { name: 'Side', type: 'radio', is_required: 1, choices: [
          { name: 'Mashed Potatoes', price: 0, is_default: 1 },
          { name: 'French Fries', price: 0 },
          { name: 'Grilled Vegetables', price: 0 },
          { name: 'Loaded Baked Potato', price: 2.00 }
        ]}
      ]
    }
  ];

  const insertOption = db.prepare(
    'INSERT INTO customization_options (id, menu_item_id, name, type, is_required) VALUES (?, ?, ?, ?, ?)'
  );
  const insertChoice = db.prepare(
    'INSERT INTO customization_choices (id, option_id, name, price_modifier, is_default) VALUES (?, ?, ?, ?, ?)'
  );

  let optionCount = 0;
  for (const cust of customizations) {
    const menuItemId = menuItemIds[cust.menuItem];
    for (const option of cust.options) {
      const optionId = uuidv4();
      insertOption.run(optionId, menuItemId, option.name, option.type, option.is_required);
      optionCount++;
      for (const choice of option.choices) {
        insertChoice.run(uuidv4(), optionId, choice.name, choice.price || 0, choice.is_default ? 1 : 0);
      }
    }
  }
  console.log(`✓ Created ${optionCount} customization options`);

  // Create some sample orders
  const customer = users.find(u => u.role === 'customer');
  const sampleOrders = [
    {
      items: [
        { name: 'Classic Cheeseburger', qty: 2 },
        { name: 'French Fries', qty: 1 }
      ],
      status: 'delivered',
      daysAgo: 5
    },
    {
      items: [
        { name: 'Margherita Pizza', qty: 1 },
        { name: 'Caesar Salad', qty: 1 },
        { name: 'Soft Drinks', qty: 2 }
      ],
      status: 'delivered',
      daysAgo: 2
    },
    {
      items: [
        { name: 'Grilled Salmon', qty: 1 },
        { name: 'Greek Salad', qty: 1 }
      ],
      status: 'preparing',
      daysAgo: 0
    }
  ];

  const insertOrder = db.prepare(
    `INSERT INTO orders (id, user_id, status, subtotal, tax, delivery_fee, total, delivery_address, order_type, estimated_time, created_at) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`
  );
  const insertOrderItem = db.prepare(
    'INSERT INTO order_items (id, order_id, menu_item_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertPayment = db.prepare(
    `INSERT INTO payments (id, order_id, user_id, amount, method, status, transaction_id, created_at) 
     VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`
  );

  let orderCount = 0;
  for (const order of sampleOrders) {
    const orderId = uuidv4();
    let subtotal = 0;
    const orderItems = [];

    for (const item of order.items) {
      const menuItem = menuItems.find(m => m.name === item.name);
      if (menuItem) {
        const price = menuItem.price;
        const total = price * item.qty;
        subtotal += total;
        orderItems.push({ menuItemId: menuItemIds[item.name], qty: item.qty, price, total });
      }
    }

    const tax = Math.round(subtotal * 0.08 * 100) / 100;
    const deliveryFee = 4.99;
    const total = Math.round((subtotal + tax + deliveryFee) * 100) / 100;
    const daysOffset = `-${order.daysAgo} days`;

    insertOrder.run(orderId, customer.id, order.status, subtotal, tax, deliveryFee, total, customer.address, 'delivery', 35, daysOffset);
    
    for (const item of orderItems) {
      insertOrderItem.run(uuidv4(), orderId, item.menuItemId, item.qty, item.price, item.total);
    }

    // Add payment for completed orders
    if (order.status === 'delivered') {
      insertPayment.run(
        uuidv4(), orderId, customer.id, total, 'credit_card', 'completed',
        `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`, daysOffset
      );
    }

    orderCount++;
  }
  console.log(`✓ Created ${orderCount} sample orders`);
  
  // Save database to disk
  saveDatabase();

  console.log('\n✅ Database seeding complete!\n');
  console.log('Test accounts:');
  console.log('  Owner:    owner@justintime.com / Owner123!');
  console.log('  Customer: customer@example.com / Customer123!\n');
}

seed().catch(console.error);
