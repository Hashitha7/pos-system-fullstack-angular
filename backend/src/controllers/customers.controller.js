const db = require('../config/database');

const getCustomers = (req, res) => {
  const { search } = req.query;
  let query = 'SELECT * FROM customers';
  const params = [];

  if (search) {
    query += ' WHERE name LIKE ? OR phone LIKE ? OR email LIKE ?';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY name ASC';
  
  const customers = db.prepare(query).all(...params);
  res.json({ success: true, data: customers });
};

const getCustomer = (req, res) => {
  const { id } = req.params;
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });

  const purchases = db.prepare(`
    SELECT s.*, COUNT(si.id) as item_count 
    FROM sales s 
    LEFT JOIN sale_items si ON s.id = si.sale_id 
    WHERE s.customer_id = ? 
    GROUP BY s.id 
    ORDER BY s.created_at DESC 
    LIMIT 10
  `).all(id);

  res.json({ success: true, data: { ...customer, recent_purchases: purchases } });
};

const createCustomer = (req, res) => {
  const { name, phone, email, address } = req.body;
  if (!name) return res.status(400).json({ success: false, message: 'Customer name is required' });

  const result = db.prepare('INSERT INTO customers (name, phone, email, address) VALUES (?, ?, ?, ?)').run(name, phone || null, email || null, address || null);
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ success: true, data: customer });
};

const updateCustomer = (req, res) => {
  const { id } = req.params;
  const { name, phone, email, address } = req.body;

  const existing = db.prepare('SELECT id FROM customers WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ success: false, message: 'Customer not found' });

  db.prepare('UPDATE customers SET name=?, phone=?, email=?, address=? WHERE id=?').run(name, phone || null, email || null, address || null, id);
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  res.json({ success: true, data: customer });
};

const deleteCustomer = (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM customers WHERE id = ?').run(id);
  res.json({ success: true, message: 'Customer deleted' });
};

module.exports = { getCustomers, getCustomer, createCustomer, updateCustomer, deleteCustomer };
