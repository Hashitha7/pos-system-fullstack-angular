const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const dbPath = path.resolve(process.env.DB_PATH || './database/pos.db');
const dbDir = path.dirname(dbPath);

// Ensure database directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize database tables
function initializeDatabase() {
  db.exec(`
    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'cashier' CHECK(role IN ('admin', 'cashier')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Categories table
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Products table
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      barcode TEXT UNIQUE,
      category_id INTEGER,
      purchase_price REAL NOT NULL DEFAULT 0,
      selling_price REAL NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      min_stock INTEGER NOT NULL DEFAULT 5,
      unit TEXT NOT NULL DEFAULT 'pcs',
      image_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    -- Customers table
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      total_purchases REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Sales table
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER,
      user_id INTEGER NOT NULL,
      subtotal REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'cash' CHECK(payment_method IN ('cash', 'card', 'mobile')),
      amount_tendered REAL DEFAULT 0,
      change_amount REAL DEFAULT 0,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'completed' CHECK(status IN ('completed', 'refunded', 'pending')),
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
    );

    -- Sale Items table
    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      discount REAL DEFAULT 0,
      subtotal REAL NOT NULL,
      FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
    );

    -- Settings table
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      value TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // Seed default admin user if not exists
  const adminExists = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!adminExists) {
    const bcrypt = require('bcryptjs');
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)
    `).run('Administrator', 'admin@pos.com', hashedPassword, 'admin');

    // Seed default cashier
    const cashierPassword = bcrypt.hashSync('cashier123', 10);
    db.prepare(`
      INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)
    `).run('Cashier 1', 'cashier@pos.com', cashierPassword, 'cashier');

    console.log('✅ Default users created (admin@pos.com / admin123)');
  }

  // Seed default categories
  const catCount = db.prepare("SELECT COUNT(*) as count FROM categories").get();
  if (catCount.count === 0) {
    const insertCat = db.prepare("INSERT OR IGNORE INTO categories (name, description) VALUES (?, ?)");
    const categories = [
      ['Food & Beverages', 'Edible items and drinks'],
      ['Electronics', 'Electronic devices and accessories'],
      ['Clothing', 'Apparel and fashion items'],
      ['Household', 'Home essentials and cleaning'],
      ['Stationery', 'Office and school supplies'],
    ];
    categories.forEach(([name, desc]) => insertCat.run(name, desc));
  }

  // Seed default products
  const prodCount = db.prepare("SELECT COUNT(*) as count FROM products").get();
  if (prodCount.count === 0) {
    const insertProd = db.prepare(`
      INSERT OR IGNORE INTO products (name, barcode, category_id, purchase_price, selling_price, stock, min_stock, unit) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const products = [
      ['Coca Cola 330ml', '5449000000996', 1, 60, 80, 100, 10, 'pcs'],
      ['Sprite 330ml', '5449000000003', 1, 55, 75, 80, 10, 'pcs'],
      ['Bread (White)', '4002244050503', 1, 90, 120, 50, 5, 'pcs'],
      ['Milk 1L', '4007817323328', 1, 180, 220, 30, 5, 'pcs'],
      ['USB Cable', '0012345678901', 2, 200, 350, 25, 5, 'pcs'],
      ['Notebook A4', '0012345678902', 5, 100, 150, 60, 10, 'pcs'],
      ['Pen (Blue)', '0012345678903', 5, 15, 25, 200, 20, 'pcs'],
      ['Soap Bar', '0012345678904', 4, 50, 80, 45, 10, 'pcs'],
    ];
    products.forEach(p => insertProd.run(...p));
  }

  // Seed default settings
  const settingCount = db.prepare("SELECT COUNT(*) as count FROM settings").get();
  if (settingCount.count === 0) {
    const insertSetting = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
    const settings = [
      ['shop_name', process.env.SHOP_NAME || 'SuperMart POS'],
      ['shop_address', process.env.SHOP_ADDRESS || 'No 123, Main Street, Colombo'],
      ['shop_phone', process.env.SHOP_PHONE || '+94 11 234 5678'],
      ['currency', process.env.CURRENCY || 'LKR'],
      ['tax_rate', process.env.TAX_RATE || '0'],
      ['receipt_footer', 'Thank you for shopping with us!'],
    ];
    settings.forEach(([key, value]) => insertSetting.run(key, value));
  }

  console.log('✅ Database initialized successfully');
}

initializeDatabase();

module.exports = db;
