const db = require('../config/database');

// Generate invoice number: INV-YYYYMMDD-XXXX
function generateInvoiceNumber() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const last = db.prepare("SELECT invoice_number FROM sales ORDER BY id DESC LIMIT 1").get();
  let seq = 1;
  if (last) {
    const lastSeq = parseInt(last.invoice_number.split('-')[2]) || 0;
    seq = lastSeq + 1;
  }
  return `INV-${dateStr}-${String(seq).padStart(4, '0')}`;
}

// GET all sales
const getSales = (req, res) => {
  const { start_date, end_date, payment_method, limit = 50 } = req.query;
  let query = `
    SELECT s.*, u.name as cashier_name, c.name as customer_name,
           COUNT(si.id) as item_count
    FROM sales s
    LEFT JOIN users u ON s.user_id = u.id
    LEFT JOIN customers c ON s.customer_id = c.id
    LEFT JOIN sale_items si ON s.id = si.sale_id
    WHERE 1=1
  `;
  const params = [];

  if (start_date) { query += ' AND DATE(s.created_at) >= ?'; params.push(start_date); }
  if (end_date) { query += ' AND DATE(s.created_at) <= ?'; params.push(end_date); }
  if (payment_method) { query += ' AND s.payment_method = ?'; params.push(payment_method); }
  
  query += ' GROUP BY s.id ORDER BY s.created_at DESC LIMIT ?';
  params.push(parseInt(limit));

  const sales = db.prepare(query).all(...params);
  res.json({ success: true, data: sales });
};

// GET single sale with items
const getSale = (req, res) => {
  const { id } = req.params;
  const sale = db.prepare(`
    SELECT s.*, u.name as cashier_name, c.name as customer_name, c.phone as customer_phone
    FROM sales s
    LEFT JOIN users u ON s.user_id = u.id
    LEFT JOIN customers c ON s.customer_id = c.id
    WHERE s.id = ? OR s.invoice_number = ?
  `).get(id, id);

  if (!sale) return res.status(404).json({ success: false, message: 'Sale not found' });

  const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(sale.id);
  res.json({ success: true, data: { ...sale, items } });
};

// CREATE sale (POS checkout)
const createSale = (req, res) => {
  const { customer_id, items, discount_amount, payment_method, amount_tendered, note } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Sale must have at least one item' });
  }

  // Get settings for tax
  const taxSetting = db.prepare("SELECT value FROM settings WHERE key = 'tax_rate'").get();
  const taxRate = parseFloat(taxSetting?.value || 0) / 100;

  // Calculate totals
  let subtotal = 0;
  const saleItems = [];

  for (const item of items) {
    const product = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1').get(item.product_id);
    if (!product) {
      return res.status(400).json({ success: false, message: `Product #${item.product_id} not found` });
    }
    if (product.stock < item.quantity) {
      return res.status(400).json({ success: false, message: `Insufficient stock for ${product.name}` });
    }
    const itemSubtotal = product.selling_price * item.quantity;
    subtotal += itemSubtotal;
    saleItems.push({ product, quantity: item.quantity, unit_price: product.selling_price, subtotal: itemSubtotal });
  }

  const discountAmt = parseFloat(discount_amount) || 0;
  const afterDiscount = subtotal - discountAmt;
  const taxAmount = afterDiscount * taxRate;
  const total = afterDiscount + taxAmount;
  const change = (parseFloat(amount_tendered) || 0) - total;

  // Create sale in transaction
  const createSaleTransaction = db.transaction(() => {
    const invoiceNumber = generateInvoiceNumber();
    const saleResult = db.prepare(`
      INSERT INTO sales (invoice_number, customer_id, user_id, subtotal, discount_amount, tax_amount, total, payment_method, amount_tendered, change_amount, note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(invoiceNumber, customer_id || null, req.user.id, subtotal, discountAmt, taxAmount, total, payment_method || 'cash', amount_tendered || 0, Math.max(0, change), note || null);

    const saleId = saleResult.lastInsertRowid;

    // Insert sale items and update stock
    for (const item of saleItems) {
      db.prepare(`
        INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, subtotal)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(saleId, item.product.id, item.product.name, item.quantity, item.unit_price, item.subtotal);

      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(item.quantity, item.product.id);
    }

    // Update customer total purchases
    if (customer_id) {
      db.prepare('UPDATE customers SET total_purchases = total_purchases + ? WHERE id = ?').run(total, customer_id);
    }

    return db.prepare(`
      SELECT s.*, u.name as cashier_name, c.name as customer_name
      FROM sales s
      LEFT JOIN users u ON s.user_id = u.id
      LEFT JOIN customers c ON s.customer_id = c.id
      WHERE s.id = ?
    `).get(saleId);
  });

  try {
    const sale = createSaleTransaction();
    const items_result = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(sale.id);
    res.status(201).json({ success: true, message: 'Sale completed', data: { ...sale, items: items_result } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getSales, getSale, createSale };
