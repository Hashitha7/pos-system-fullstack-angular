const db = require('../config/database');

const getSettings = (req, res) => {
  const settings = db.prepare('SELECT key, value FROM settings').all();
  const settingsObj = settings.reduce((acc, s) => ({ ...acc, [s.key]: s.value }), {});
  res.json({ success: true, data: settingsObj });
};

const updateSettings = (req, res) => {
  const updates = req.body;
  const updateSetting = db.prepare("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))");
  
  const updateMany = db.transaction(() => {
    for (const [key, value] of Object.entries(updates)) {
      updateSetting.run(key, String(value));
    }
  });

  updateMany();
  res.json({ success: true, message: 'Settings updated' });
};

// User management (admin only)
const getUsers = (req, res) => {
  const users = db.prepare('SELECT id, name, email, role, is_active, created_at FROM users ORDER BY name').all();
  res.json({ success: true, data: users });
};

const createUser = (req, res) => {
  const bcrypt = require('bcryptjs');
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
  }
  try {
    const hashed = bcrypt.hashSync(password, 10);
    const result = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(name, email, hashed, role || 'cashier');
    const user = db.prepare('SELECT id, name, email, role, is_active FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    if (error.message.includes('UNIQUE')) {
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

const toggleUserStatus = (req, res) => {
  const { id } = req.params;
  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ success: false, message: 'Cannot deactivate your own account' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  
  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(user.is_active ? 0 : 1, id);
  res.json({ success: true, message: `User ${user.is_active ? 'deactivated' : 'activated'}` });
};

module.exports = { getSettings, updateSettings, getUsers, createUser, toggleUserStatus };
