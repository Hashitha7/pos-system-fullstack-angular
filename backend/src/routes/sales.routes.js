const express = require('express');
const router = express.Router();
const { getSales, getSale, createSale } = require('../controllers/sales.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);
router.get('/', getSales);
router.get('/:id', getSale);
router.post('/', createSale);

module.exports = router;
