import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ReportsService } from '../../core/services/data.service';

@Component({
  selector: 'app-reports',
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="reports animate-fade-in">
      <div class="page-header">
        <div>
          <h2 class="page-title">Sales Reports</h2>
          <p class="page-subtitle">Business performance analytics</p>
        </div>
        <div class="filters">
          <input type="date" [(ngModel)]="startDate" (change)="loadReport()" class="date-input" id="rpt-from" />
          <input type="date" [(ngModel)]="endDate" (change)="loadReport()" class="date-input" id="rpt-to" />
          <select [(ngModel)]="groupBy" (change)="loadReport()" class="filter-select" id="rpt-group">
            <option value="day">Daily</option>
            <option value="week">Weekly</option>
            <option value="month">Monthly</option>
          </select>
        </div>
      </div>

      <!-- Summary Cards -->
      @if (summary) {
        <div class="summary-grid">
          <div class="sum-card">
            <div class="sum-icon revenue"><mat-icon>payments</mat-icon></div>
            <div class="sum-info">
              <span class="sum-value">Rs. {{ formatNum(summary.total_revenue) }}</span>
              <span class="sum-label">Total Revenue</span>
            </div>
          </div>
          <div class="sum-card">
            <div class="sum-icon transactions"><mat-icon>receipt</mat-icon></div>
            <div class="sum-info">
              <span class="sum-value">{{ summary.total_transactions }}</span>
              <span class="sum-label">Total Transactions</span>
            </div>
          </div>
          <div class="sum-card">
            <div class="sum-icon avg"><mat-icon>trending_up</mat-icon></div>
            <div class="sum-info">
              <span class="sum-value">Rs. {{ formatNum(summary.avg_sale) }}</span>
              <span class="sum-label">Average Sale</span>
            </div>
          </div>
          <div class="sum-card">
            <div class="sum-icon discount"><mat-icon>local_offer</mat-icon></div>
            <div class="sum-info">
              <span class="sum-value">Rs. {{ formatNum(summary.total_discount) }}</span>
              <span class="sum-label">Total Discounts</span>
            </div>
          </div>
        </div>
      }

      <!-- Chart -->
      <div class="card chart-section">
        <div class="card-header-row">
          <h3 class="section-title">Revenue Chart</h3>
          <span class="period-badge">{{ startDate }} to {{ endDate }}</span>
        </div>
        <div class="bar-chart-wrap">
          @if (reportData.length > 0) {
            <div class="chart-bars">
              @for (row of reportData; track row.period) {
                <div class="chart-bar-item">
                  <div class="chart-bar-wrap">
                    <div class="chart-bar" [style.height.%]="getBarHeight(row.revenue)" [title]="'Rs. ' + formatNum(row.revenue)">
                      <span class="bar-value">Rs. {{ formatNum(row.revenue) }}</span>
                    </div>
                  </div>
                  <span class="bar-period">{{ row.period }}</span>
                  <span class="bar-txn">{{ row.transactions }} txn</span>
                </div>
              }
            </div>
          } @else {
            <div class="no-data">
              <mat-icon>bar_chart</mat-icon>
              <span>No data for selected period</span>
            </div>
          }
        </div>
      </div>

      <!-- Data Table -->
      <div class="card">
        <h3 class="section-title" style="margin-bottom: 16px;">Detailed Report</h3>
        <div class="report-table">
          <div class="rpt-header rpt-row">
            <span>Period</span>
            <span>Transactions</span>
            <span>Revenue</span>
            <span>Discount</span>
          </div>
          @for (row of reportData; track row.period) {
            <div class="rpt-row">
              <span class="rpt-period">{{ row.period }}</span>
              <span class="rpt-txn">{{ row.transactions }}</span>
              <span class="rpt-rev">Rs. {{ formatNum(row.revenue) }}</span>
              <span class="rpt-disc">Rs. {{ formatNum(row.total_discount) }}</span>
            </div>
          }
          @if (reportData.length === 0) {
            <p class="empty-msg">No data available</p>
          }
        </div>
      </div>

      <!-- Low Stock Alert -->
      <div class="card">
        <h3 class="section-title" style="margin-bottom: 16px;">
          <mat-icon style="color: var(--warning); vertical-align: middle;">warning</mat-icon>
          Low Stock Products ({{ lowStockProducts.length }})
        </h3>
        @if (lowStockProducts.length > 0) {
          <div class="low-stock-grid">
            @for (p of lowStockProducts; track p.id) {
              <div class="ls-item">
                <div class="ls-icon"><mat-icon>inventory_2</mat-icon></div>
                <div class="ls-info">
                  <span class="ls-name">{{ p.name }}</span>
                  <span class="ls-cat">{{ p.category_name || 'Uncategorized' }}</span>
                </div>
                <div class="ls-stock">
                  <span class="ls-num" [class.ls-out]="p.stock === 0">{{ p.stock }} {{ p.unit }}</span>
                  <span class="badge" [class]="p.stock === 0 ? 'badge-danger' : 'badge-warning'">{{ p.stock === 0 ? 'OUT' : 'LOW' }}</span>
                </div>
              </div>
            }
          </div>
        } @else {
          <p class="empty-msg" style="color: var(--success);">✅ All products are well-stocked!</p>
        }
      </div>
    </div>
  `,
  styles: [`
    .reports { display: flex; flex-direction: column; gap: 20px; }
    .filters { display: flex; gap: 10px; }
    .date-input, .filter-select { background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; color: var(--text-primary); font-size: 13px; outline: none; }
    .date-input:focus, .filter-select:focus { border-color: var(--primary); }
    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .sum-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; display: flex; align-items: center; gap: 16px; transition: var(--transition); }
    .sum-card:hover { transform: translateY(-2px); box-shadow: var(--shadow); }
    .sum-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
    .sum-icon.revenue { background: rgba(76,175,130,0.15); }
    .sum-icon.revenue mat-icon { color: var(--success); }
    .sum-icon.transactions { background: rgba(108,99,255,0.15); }
    .sum-icon.transactions mat-icon { color: var(--primary-light); }
    .sum-icon.avg { background: rgba(255,181,71,0.15); }
    .sum-icon.avg mat-icon { color: var(--warning); }
    .sum-icon.discount { background: rgba(255,101,132,0.15); }
    .sum-icon.discount mat-icon { color: var(--secondary); }
    .sum-value { display: block; font-size: 20px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.5px; }
    .sum-label { font-size: 12px; color: var(--text-muted); }
    .chart-section { }
    .card-header-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
    .section-title { font-size: 15px; font-weight: 700; color: var(--text-primary); }
    .period-badge { font-size: 12px; color: var(--text-muted); padding: 4px 10px; background: rgba(255,255,255,0.04); border-radius: 6px; border: 1px solid var(--border); }
    .bar-chart-wrap { height: 200px; }
    .chart-bars { display: flex; align-items: flex-end; gap: 8px; height: 100%; padding-bottom: 36px; overflow-x: auto; }
    .chart-bar-item { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 60px; height: 100%; flex: 1; }
    .chart-bar-wrap { flex: 1; width: 100%; display: flex; align-items: flex-end; }
    .chart-bar { width: 100%; background: linear-gradient(180deg, var(--primary-light), var(--primary-dark)); border-radius: 6px 6px 0 0; min-height: 4px; transition: height 0.5s ease; position: relative; cursor: pointer; }
    .chart-bar:hover { filter: brightness(1.2); }
    .bar-value { display: none; position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); background: var(--bg-card2); border: 1px solid var(--border); color: var(--text-primary); padding: 3px 8px; border-radius: 6px; font-size: 11px; white-space: nowrap; margin-bottom: 4px; }
    .chart-bar:hover .bar-value { display: block; }
    .bar-period { font-size: 10px; color: var(--text-muted); text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    .bar-txn { font-size: 10px; color: var(--text-muted); }
    .no-data { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: var(--text-muted); }
    .no-data mat-icon { font-size: 48px; opacity: 0.3; }
    .report-table { display: flex; flex-direction: column; gap: 0; }
    .rpt-row { display: grid; grid-template-columns: 2fr 1fr 1.5fr 1.5fr; gap: 16px; padding: 10px 14px; border-bottom: 1px solid var(--border); font-size: 13px; }
    .rpt-header { font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.6px; background: rgba(255,255,255,0.03); border-radius: 8px 8px 0 0; }
    .rpt-period { color: var(--text-primary); font-weight: 500; }
    .rpt-txn { color: var(--text-secondary); }
    .rpt-rev { color: var(--success); font-weight: 600; }
    .rpt-disc { color: var(--warning); }
    .empty-msg { text-align: center; padding: 20px; color: var(--text-muted); font-size: 13px; }
    .low-stock-grid { display: flex; flex-direction: column; gap: 8px; }
    .ls-item { display: flex; align-items: center; gap: 12px; padding: 12px; background: rgba(255,181,71,0.04); border: 1px solid rgba(255,181,71,0.15); border-radius: 8px; }
    .ls-icon { width: 36px; height: 36px; background: rgba(255,181,71,0.12); border-radius: 8px; display: flex; align-items: center; justify-content: center; }
    .ls-icon mat-icon { color: var(--warning); font-size: 18px; }
    .ls-info { flex: 1; }
    .ls-name { display: block; font-size: 13px; font-weight: 600; color: var(--text-primary); }
    .ls-cat { font-size: 11px; color: var(--text-muted); }
    .ls-stock { display: flex; align-items: center; gap: 8px; }
    .ls-num { font-size: 14px; font-weight: 700; color: var(--warning); }
    .ls-out { color: var(--danger) !important; }
    .card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; }
  `]
})
export class ReportsComponent implements OnInit {
  reportData: any[] = [];
  summary: any = null;
  lowStockProducts: any[] = [];
  groupBy = 'day';
  startDate = '';
  endDate = '';
  maxRevenue = 1;

  constructor(private reportsService: ReportsService) {}

  ngOnInit() {
    const today = new Date();
    this.endDate = today.toISOString().slice(0, 10);
    this.startDate = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    this.loadReport();
    this.loadLowStock();
  }

  loadReport() {
    this.reportsService.getSalesReport({ start_date: this.startDate, end_date: this.endDate, group_by: this.groupBy }).subscribe(res => {
      this.reportData = res.data.report;
      this.summary = res.data.summary;
      this.maxRevenue = Math.max(...this.reportData.map((r: any) => r.revenue), 1);
    });
  }

  loadLowStock() {
    this.reportsService.getLowStockReport().subscribe(res => this.lowStockProducts = res.data);
  }

  getBarHeight(revenue: number): number {
    return (revenue / this.maxRevenue) * 100;
  }

  formatNum(n: number): string {
    return (n || 0).toLocaleString('en-LK', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }
}
