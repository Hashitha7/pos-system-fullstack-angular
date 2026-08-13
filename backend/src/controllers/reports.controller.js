const db = require('../config/database');

// Dashboard summary
const getDashboardStats = (req, res) => {
  const today = new Date().toISOString().slice(0, 10);

  const todaySales = db.prepare(`
    SELECT COUNT(*) as count, COALESCE(SUM(total), 0) as revenue 
    FROM sales WHERE DATE(created_at) = ?
  `).get(today);

  const totalProducts = db.prepare("SELECT COUNT(*) as count FROM products WHERE is_active = 1").get();
  const lowStockProducts = db.prepare("SELECT COUNT(*) as count FROM products WHERE stock <= min_stock AND is_active = 1").get();
  const totalCustomers = db.prepare("SELECT COUNT(*) as count FROM customers").get();

  // Last 7 days sales
  const last7Days = db.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as transactions, COALESCE(SUM(total), 0) as revenue
    FROM sales
    WHERE DATE(created_at) >= DATE('now', '-6 days')
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `).all();

  // Top 5 selling products
  const topProducts = db.prepare(`
    SELECT si.product_name, SUM(si.quantity) as total_sold, SUM(si.subtotal) as revenue
    FROM sale_items si
    JOIN sales s ON si.sale_id = s.id
    WHERE DATE(s.created_at) >= DATE('now', '-30 days')
    GROUP BY si.product_name
    ORDER BY total_sold DESC
    LIMIT 5
  `).all();

  // Recent transactions
  const recentSales = db.prepare(`
    SELECT s.id, s.invoice_number, s.total, s.payment_method, s.created_at,
           u.name as cashier_name, c.name as customer_name,
           COUNT(si.id) as item_count
    FROM sales s
    LEFT JOIN users u ON s.user_id = u.id
    LEFT JOIN customers c ON s.customer_id = c.id
    LEFT JOIN sale_items si ON s.id = si.sale_id
    GROUP BY s.id
    ORDER BY s.created_at DESC
    LIMIT 5
  `).all();

  // Payment method breakdown (today)
  const paymentBreakdown = db.prepare(`
    SELECT payment_method, COUNT(*) as count, SUM(total) as amount
    FROM sales
    WHERE DATE(created_at) = ?
    GROUP BY payment_method
  `).all(today);

  res.json({
    success: true,
    data: {
      today: {
        transactions: todaySales.count,
        revenue: todaySales.revenue
      },
      totals: {
        products: totalProducts.count,
        low_stock: lowStockProducts.count,
        customers: totalCustomers.count
      },
      last7Days,
      topProducts,
      recentSales,
      paymentBreakdown
    }
  });
};

// Sales report
const getSalesReport = (req, res) => {
  const { start_date, end_date, group_by = 'day' } = req.query;
  const start = start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const end = end_date || new Date().toISOString().slice(0, 10);

  let dateFormat;
  if (group_by === 'month') dateFormat = "strftime('%Y-%m', created_at)";
  else if (group_by === 'week') dateFormat = "strftime('%Y-W%W', created_at)";
  else dateFormat = "DATE(created_at)";

  const report = db.prepare(`
    SELECT 
      ${dateFormat} as period,
      COUNT(*) as transactions,
      SUM(total) as revenue,
      SUM(discount_amount) as total_discount,
      SUM(tax_amount) as total_tax
    FROM sales
    WHERE DATE(created_at) BETWEEN ? AND ?
    GROUP BY period
    ORDER BY period ASC
  `).all(start, end);

  const summary = db.prepare(`
    SELECT 
      COUNT(*) as total_transactions,
      COALESCE(SUM(total), 0) as total_revenue,
      COALESCE(AVG(total), 0) as avg_sale,
      COALESCE(SUM(discount_amount), 0) as total_discount
    FROM sales
    WHERE DATE(created_at) BETWEEN ? AND ?
  `).get(start, end);

  res.json({ success: true, data: { report, summary, period: { start, end } } });
};

// Low stock report
const getLowStockReport = (req, res) => {
  const products = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.stock <= p.min_stock AND p.is_active = 1
    ORDER BY p.stock ASC
  `).all();

  res.json({ success: true, data: products });
};

module.exports = { getDashboardStats, getSalesReport, getLowStockReport };
