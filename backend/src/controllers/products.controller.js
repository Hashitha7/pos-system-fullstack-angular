const db = require('../config/database');

// GET all products
const getProducts = (req, res) => {
  const { search, category_id, low_stock } = req.query;
  let query = `
    SELECT p.*, c.name as category_name 
    FROM products p 
    LEFT JOIN categories c ON p.category_id = c.id 
    WHERE p.is_active = 1
  `;
  const params = [];

  if (search) {
    query += ` AND (p.name LIKE ? OR p.barcode LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category_id) {
    query += ` AND p.category_id = ?`;
    params.push(category_id);
  }
  if (low_stock === 'true') {
    query += ` AND p.stock <= p.min_stock`;
  }
  query += ` ORDER BY p.name ASC`;

  const products = db.prepare(query).all(...params);
  res.json({ success: true, data: products });
};

// GET single product (by id or barcode)
const getProduct = (req, res) => {
  const { id } = req.params;
  const product = db.prepare(`
    SELECT p.*, c.name as category_name 
    FROM products p 
    LEFT JOIN categories c ON p.category_id = c.id 
    WHERE p.id = ? OR p.barcode = ?
  `).get(id, id);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }
  res.json({ success: true, data: product });
};

// CREATE product
const createProduct = (req, res) => {
  const { name, barcode, category_id, purchase_price, selling_price, stock, min_stock, unit } = req.body;

  if (!name || !selling_price) {
    return res.status(400).json({ success: false, message: 'Name and selling price are required' });
  }

  try {
    const result = db.prepare(`
      INSERT INTO products (name, barcode, category_id, purchase_price, selling_price, stock, min_stock, unit)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, barcode || null, category_id || null, purchase_price || 0, selling_price, stock || 0, min_stock || 5, unit || 'pcs');

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Product created successfully', data: product });
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return res.status(400).json({ success: false, message: 'Barcode already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// UPDATE product
const updateProduct = (req, res) => {
  const { id } = req.params;
  const { name, barcode, category_id, purchase_price, selling_price, stock, min_stock, unit, is_active } = req.body;

  const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  try {
    db.prepare(`
      UPDATE products SET name=?, barcode=?, category_id=?, purchase_price=?, selling_price=?, 
      stock=?, min_stock=?, unit=?, is_active=?, updated_at=datetime('now')
      WHERE id=?
    `).run(name, barcode || null, category_id || null, purchase_price || 0, selling_price, 
           stock, min_stock || 5, unit || 'pcs', is_active !== undefined ? is_active : 1, id);

    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    res.json({ success: true, message: 'Product updated successfully', data: product });
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return res.status(400).json({ success: false, message: 'Barcode already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE product (soft delete)
const deleteProduct = (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }
  db.prepare("UPDATE products SET is_active = 0 WHERE id = ?").run(id);
  res.json({ success: true, message: 'Product deleted successfully' });
};

// Update stock
const updateStock = (req, res) => {
  const { id } = req.params;
  const { quantity, operation } = req.body; // operation: 'add' | 'subtract' | 'set'
  
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  let newStock;
  if (operation === 'add') newStock = product.stock + quantity;
  else if (operation === 'subtract') newStock = Math.max(0, product.stock - quantity);
  else newStock = quantity;

  db.prepare("UPDATE products SET stock = ? WHERE id = ?").run(newStock, id);
  res.json({ success: true, message: 'Stock updated', data: { stock: newStock } });
};

module.exports = { getProducts, getProduct, createProduct, updateProduct, deleteProduct, updateStock };
