const db = require('../config/database');

const getCategories = (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY name ASC').all();
  res.json({ success: true, data: categories });
};

const createCategory = (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ success: false, message: 'Category name is required' });

  try {
    const result = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)').run(name, description || null);
    const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateCategory = (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;
  
  const existing = db.prepare('SELECT id FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ success: false, message: 'Category not found' });

  db.prepare('UPDATE categories SET name = ?, description = ? WHERE id = ?').run(name, description || null, id);
  const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  res.json({ success: true, data: category });
};

const deleteCategory = (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT id FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ success: false, message: 'Category not found' });

  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ success: true, message: 'Category deleted' });
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
