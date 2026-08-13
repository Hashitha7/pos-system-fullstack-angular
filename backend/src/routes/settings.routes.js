const express = require('express');
const router = express.Router();
const { getSettings, updateSettings, getUsers, createUser, toggleUserStatus } = require('../controllers/settings.controller');
const { authenticate, requireAdmin } = require('../middleware/auth.middleware');

router.use(authenticate);
router.get('/', getSettings);
router.put('/', requireAdmin, updateSettings);
router.get('/users', requireAdmin, getUsers);
router.post('/users', requireAdmin, createUser);
router.patch('/users/:id/toggle', requireAdmin, toggleUserStatus);

module.exports = router;
