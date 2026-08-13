import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { ReportsService } from '../../core/services/data.service';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, MatIconModule, RouterModule],
  template: `
    <div class="dashboard animate-fade-in">

      <!-- Stats Grid -->
      <div class="stats-grid">
        <div class="stat-card primary">
          <div class="stat-icon"><mat-icon>payments</mat-icon></div>
          <div class="stat-info">
            <span class="stat-value">Rs. {{ formatNum(stats?.today?.revenue || 0) }}</span>
            <span class="stat-label">Today's Revenue</span>
          </div>
          <div class="stat-trend up">
            <mat-icon>trending_up</mat-icon>
          </div>
        </div>

        <div class="stat-card success">
          <div class="stat-icon"><mat-icon>receipt</mat-icon></div>
          <div class="stat-info">
            <span class="stat-value">{{ stats?.today?.transactions || 0 }}</span>
            <span class="stat-label">Today's Transactions</span>
          </div>
          <div class="stat-trend up"><mat-icon>trending_up</mat-icon></div>
        </div>

        <div class="stat-card warning">
          <div class="stat-icon"><mat-icon>inventory_2</mat-icon></div>
          <div class="stat-info">
            <span class="stat-value">{{ stats?.totals?.products || 0 }}</span>
            <span class="stat-label">Total Products</span>
          </div>
          @if ((stats?.totals?.low_stock || 0) > 0) {
            <div class="stat-alert">
              <mat-icon>warning</mat-icon>
              {{ stats?.totals?.low_stock }} low stock
            </div>
          }
        </div>

        <div class="stat-card info">
          <div class="stat-icon"><mat-icon>people</mat-icon></div>
          <div class="stat-info">
            <span class="stat-value">{{ stats?.totals?.customers || 0 }}</span>
            <span class="stat-label">Total Customers</span>
          </div>
        </div>
      </div>

      <!-- Middle Row: Chart + Top Products -->
      <div class="mid-row">

        <!-- 7-Day Sales Chart -->
        <div class="card chart-card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Sales - Last 7 Days</h3>
              <p class="card-subtitle">Daily revenue trend</p>
            </div>
            <span class="badge badge-primary">7 Days</span>
          </div>
          <div class="chart-container">
            <div class="bar-chart">
              @for (day of last7Days; track day.date) {
                <div class="bar-item">
                  <div class="bar-wrap">
                    <div class="bar-fill" [style.height.%]="getBarHeight(day.revenue)" [title]="'Rs. ' + formatNum(day.revenue)">
                      <div class="bar-tooltip">Rs. {{ formatNum(day.revenue) }}</div>
                    </div>
                  </div>
                  <span class="bar-label">{{ formatDay(day.date) }}</span>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Top Products -->
        <div class="card top-products-card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Top Products</h3>
              <p class="card-subtitle">Best selling this month</p>
            </div>
          </div>
          <div class="top-list">
            @for (p of topProducts; track p.product_name; let i = $index) {
              <div class="top-item">
                <div class="top-rank" [class]="'rank-' + (i+1)">{{ i + 1 }}</div>
                <div class="top-info">
                  <span class="top-name">{{ p.product_name }}</span>
                  <span class="top-sold">{{ p.total_sold }} units sold</span>
                </div>
                <span class="top-revenue">Rs. {{ formatNum(p.revenue) }}</span>
              </div>
            }
            @if (!topProducts.length) {
              <p class="empty-msg">No sales data yet</p>
            }
          </div>
        </div>
      </div>

      <!-- Bottom Row: Recent Sales + Payment Methods -->
      <div class="bot-row">

        <!-- Recent Transactions -->
        <div class="card recent-card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Recent Transactions</h3>
              <p class="card-subtitle">Latest sales activity</p>
            </div>
            <a routerLink="/sales" class="view-all">View All</a>
          </div>
          <div class="recent-list">
            @for (sale of recentSales; track sale.id) {
              <div class="recent-item">
                <div class="sale-icon">
                  <mat-icon>{{ sale.payment_method === 'cash' ? 'payments' : 'credit_card' }}</mat-icon>
                </div>
                <div class="sale-info">
                  <span class="sale-inv">{{ sale.invoice_number }}</span>
                  <span class="sale-detail">{{ sale.cashier_name }} • {{ sale.item_count }} items</span>
                </div>
                <div class="sale-right">
                  <span class="sale-amount">Rs. {{ formatNum(sale.total) }}</span>
                  <span class="sale-time">{{ formatTime(sale.created_at) }}</span>
                </div>
              </div>
            }
            @if (!recentSales.length) {
              <p class="empty-msg">No transactions yet today</p>
            }
          </div>
        </div>

        <!-- Payment Breakdown -->
        <div class="card payment-card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Payment Methods</h3>
              <p class="card-subtitle">Today's breakdown</p>
            </div>
          </div>
          <div class="payment-list">
            @for (p of paymentBreakdown; track p.payment_method) {
              <div class="payment-item">
                <div class="payment-icon" [class]="'pm-' + p.payment_method">
                  <mat-icon>{{ p.payment_method === 'cash' ? 'payments' : p.payment_method === 'card' ? 'credit_card' : 'phone_android' }}</mat-icon>
                </div>
                <div class="payment-info">
                  <span class="payment-method-name">{{ p.payment_method | titlecase }}</span>
                  <span class="payment-count">{{ p.count }} transactions</span>
                </div>
                <span class="payment-amount">Rs. {{ formatNum(p.amount) }}</span>
              </div>
            }
            @if (!paymentBreakdown.length) {
              <p class="empty-msg">No payments today</p>
            }
          </div>

          <!-- Quick Actions -->
          <div class="quick-actions">
            <h4 class="qa-title">Quick Actions</h4>
            <a routerLink="/pos" class="qa-btn pos-btn">
              <mat-icon>point_of_sale</mat-icon>
              New Sale
            </a>
            <a routerLink="/inventory" class="qa-btn inv-btn">
              <mat-icon>add_box</mat-icon>
              Add Product
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard { display: flex; flex-direction: column; gap: 20px; }

    /* Stats Grid */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
    }

    .stat-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      position: relative;
      overflow: hidden;
      transition: var(--transition);
    }

    .stat-card::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 2px;
    }

    .stat-card.primary::before { background: linear-gradient(90deg, var(--primary), var(--primary-light)); }
    .stat-card.success::before { background: linear-gradient(90deg, var(--success), var(--accent)); }
    .stat-card.warning::before { background: linear-gradient(90deg, var(--warning), #ffcc70); }
    .stat-card.info::before    { background: linear-gradient(90deg, var(--accent), #00c8ff); }

    .stat-card:hover { transform: translateY(-3px); box-shadow: var(--shadow); }

    .stat-icon {
      width: 48px; height: 48px;
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }

    .primary .stat-icon { background: rgba(108,99,255,0.15); }
    .success .stat-icon { background: rgba(76,175,130,0.15); }
    .warning .stat-icon { background: rgba(255,181,71,0.15); }
    .info    .stat-icon { background: rgba(67,217,173,0.15); }

    .primary .stat-icon mat-icon { color: var(--primary-light); }
    .success .stat-icon mat-icon { color: var(--success); }
    .warning .stat-icon mat-icon { color: var(--warning); }
    .info    .stat-icon mat-icon { color: var(--accent); }

    .stat-info { flex: 1; }
    .stat-value { display: block; font-size: 22px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; }
    .stat-label { font-size: 12px; color: var(--text-muted); }

    .stat-trend { color: var(--success); }
    .stat-trend mat-icon { font-size: 20px; }

    .stat-alert {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
      color: var(--warning);
      position: absolute;
      bottom: 10px; right: 12px;
    }
    .stat-alert mat-icon { font-size: 14px; }

    /* Middle Row */
    .mid-row {
      display: grid;
      grid-template-columns: 1fr 340px;
      gap: 16px;
    }

    .card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; }

    .card-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 20px;
    }

    .card-title { font-size: 15px; font-weight: 700; color: var(--text-primary); }
    .card-subtitle { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

    /* Bar Chart */
    .chart-container { height: 160px; }

    .bar-chart {
      display: flex;
      align-items: flex-end;
      gap: 8px;
      height: 100%;
      padding-bottom: 24px;
    }

    .bar-item {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      height: 100%;
    }

    .bar-wrap {
      flex: 1;
      width: 100%;
      display: flex;
      align-items: flex-end;
    }

    .bar-fill {
      width: 100%;
      background: linear-gradient(180deg, var(--primary-light), var(--primary-dark));
      border-radius: 4px 4px 0 0;
      min-height: 4px;
      transition: height 0.5s ease;
      cursor: pointer;
      position: relative;
    }

    .bar-fill:hover { background: linear-gradient(180deg, #a09aff, var(--primary)); }

    .bar-tooltip {
      display: none;
      position: absolute;
      bottom: 100%;
      left: 50%;
      transform: translateX(-50%);
      background: var(--bg-card2);
      border: 1px solid var(--border);
      color: var(--text-primary);
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 11px;
      white-space: nowrap;
      margin-bottom: 4px;
      z-index: 10;
    }

    .bar-fill:hover .bar-tooltip { display: block; }

    .bar-label { font-size: 10px; color: var(--text-muted); }

    /* Top Products */
    .top-list { display: flex; flex-direction: column; gap: 10px; }

    .top-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px;
      background: rgba(255,255,255,0.03);
      border-radius: 8px;
      border: 1px solid transparent;
      transition: var(--transition);
    }

    .top-item:hover { border-color: var(--border); background: rgba(108,99,255,0.05); }

    .top-rank {
      width: 26px; height: 26px;
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 12px;
      font-weight: 700;
      flex-shrink: 0;
    }

    .rank-1 { background: rgba(255,215,0,0.2); color: #FFD700; }
    .rank-2 { background: rgba(192,192,192,0.2); color: #C0C0C0; }
    .rank-3 { background: rgba(205,127,50,0.2); color: #CD7F32; }
    .rank-4, .rank-5 { background: rgba(255,255,255,0.05); color: var(--text-muted); }

    .top-info { flex: 1; overflow: hidden; }
    .top-name { display: block; font-size: 13px; font-weight: 500; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .top-sold { font-size: 11px; color: var(--text-muted); }
    .top-revenue { font-size: 13px; font-weight: 600; color: var(--success); white-space: nowrap; }

    /* Bottom Row */
    .bot-row {
      display: grid;
      grid-template-columns: 1fr 340px;
      gap: 16px;
    }

    .recent-list { display: flex; flex-direction: column; gap: 8px; }

    .recent-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: rgba(255,255,255,0.02);
      border-radius: 8px;
      border: 1px solid var(--border);
      transition: var(--transition);
    }

    .recent-item:hover { background: rgba(108,99,255,0.05); }

    .sale-icon {
      width: 36px; height: 36px;
      background: rgba(108,99,255,0.12);
      border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
    }

    .sale-icon mat-icon { color: var(--primary-light); font-size: 18px; }

    .sale-info { flex: 1; }
    .sale-inv { display: block; font-size: 13px; font-weight: 600; color: var(--text-primary); }
    .sale-detail { font-size: 11px; color: var(--text-muted); }

    .sale-right { text-align: right; }
    .sale-amount { display: block; font-size: 14px; font-weight: 700; color: var(--success); }
    .sale-time { font-size: 11px; color: var(--text-muted); }

    .view-all {
      font-size: 12px;
      color: var(--primary-light);
      text-decoration: none;
      font-weight: 500;
      padding: 4px 10px;
      border: 1px solid rgba(108,99,255,0.3);
      border-radius: 6px;
      transition: var(--transition);
    }

    .view-all:hover { background: rgba(108,99,255,0.1); }

    /* Payment card */
    .payment-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; }

    .payment-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px;
      border-radius: 8px;
      background: rgba(255,255,255,0.03);
    }

    .payment-icon {
      width: 36px; height: 36px;
      border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
    }

    .pm-cash { background: rgba(76,175,130,0.15); }
    .pm-cash mat-icon { color: var(--success); font-size: 20px; }
    .pm-card { background: rgba(108,99,255,0.15); }
    .pm-card mat-icon { color: var(--primary-light); font-size: 20px; }
    .pm-mobile { background: rgba(67,217,173,0.15); }
    .pm-mobile mat-icon { color: var(--accent); font-size: 20px; }

    .payment-info { flex: 1; }
    .payment-method-name { display: block; font-size: 13px; font-weight: 500; color: var(--text-primary); }
    .payment-count { font-size: 11px; color: var(--text-muted); }
    .payment-amount { font-size: 13px; font-weight: 600; color: var(--text-primary); white-space: nowrap; }

    /* Quick Actions */
    .quick-actions {
      padding-top: 16px;
      border-top: 1px solid var(--border);
    }

    .qa-title { font-size: 12px; color: var(--text-muted); margin-bottom: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.6px; }

    .qa-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      margin-bottom: 8px;
      transition: var(--transition);
    }

    .pos-btn {
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      color: white;
      box-shadow: 0 4px 12px rgba(108,99,255,0.3);
    }

    .pos-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 18px rgba(108,99,255,0.4); }

    .inv-btn {
      background: rgba(255,255,255,0.05);
      color: var(--text-secondary);
      border: 1px solid var(--border);
    }

    .inv-btn:hover { background: rgba(255,255,255,0.08); color: var(--text-primary); }

    .empty-msg { color: var(--text-muted); font-size: 13px; text-align: center; padding: 20px 0; }
  `]
})
export class DashboardComponent implements OnInit {
  stats: any = null;
  last7Days: any[] = [];
  topProducts: any[] = [];
  recentSales: any[] = [];
  paymentBreakdown: any[] = [];
  maxRevenue = 0;

  constructor(private reportsService: ReportsService) {}

  ngOnInit() {
    this.loadStats();
  }

  loadStats() {
    this.reportsService.getDashboardStats().subscribe({
      next: (res) => {
        this.stats = res.data;
        this.last7Days = res.data.last7Days || [];
        this.topProducts = res.data.topProducts || [];
        this.recentSales = res.data.recentSales || [];
        this.paymentBreakdown = res.data.paymentBreakdown || [];
        this.maxRevenue = Math.max(...this.last7Days.map((d: any) => d.revenue), 1);
      }
    });
  }

  getBarHeight(revenue: number): number {
    return this.maxRevenue > 0 ? (revenue / this.maxRevenue) * 100 : 0;
  }

  formatNum(n: number): string {
    return (n || 0).toLocaleString('en-LK', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  formatDay(date: string): string {
    return new Date(date).toLocaleDateString('en', { weekday: 'short' });
  }

  formatTime(dt: string): string {
    return new Date(dt).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
  }
}
