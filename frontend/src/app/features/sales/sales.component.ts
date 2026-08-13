import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { SalesService } from '../../core/services/sales.service';

@Component({
  selector: 'app-sales',
  imports: [CommonModule, FormsModule, MatIconModule, MatTableModule],
  template: `
    <div class="sales-page animate-fade-in">
      <div class="page-header">
        <div>
          <h2 class="page-title">Sales History</h2>
          <p class="page-subtitle">All completed transactions</p>
        </div>
      </div>

      <div class="card filters-bar">
        <div class="filter-row">
          <div class="date-range">
            <div class="date-field">
              <label>From Date</label>
              <input type="date" [(ngModel)]="startDate" (change)="loadSales()" class="date-input" id="sales-from" />
            </div>
            <div class="date-field">
              <label>To Date</label>
              <input type="date" [(ngModel)]="endDate" (change)="loadSales()" class="date-input" id="sales-to" />
            </div>
          </div>
          <select [(ngModel)]="paymentFilter" (change)="loadSales()" class="filter-select" id="sales-payment-filter">
            <option value="">All Payments</option>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="mobile">Mobile</option>
          </select>
        </div>
      </div>

      <div class="card table-card">
        <table mat-table [dataSource]="sales" class="w-full">
          <ng-container matColumnDef="invoice">
            <th mat-header-cell *matHeaderCellDef>Invoice</th>
            <td mat-cell *matCellDef="let s">
              <span class="invoice-num">{{ s.invoice_number }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="datetime">
            <th mat-header-cell *matHeaderCellDef>Date & Time</th>
            <td mat-cell *matCellDef="let s">
              <span class="dt-text">{{ formatDate(s.created_at) }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="cashier">
            <th mat-header-cell *matHeaderCellDef>Cashier</th>
            <td mat-cell *matCellDef="let s">
              <span class="cashier-txt">{{ s.cashier_name }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="items">
            <th mat-header-cell *matHeaderCellDef>Items</th>
            <td mat-cell *matCellDef="let s">
              <span class="badge badge-primary">{{ s.item_count }} items</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="payment">
            <th mat-header-cell *matHeaderCellDef>Payment</th>
            <td mat-cell *matCellDef="let s">
              <span class="badge" [ngClass]="paymentClass(s.payment_method)">
                {{ s.payment_method | titlecase }}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="total">
            <th mat-header-cell *matHeaderCellDef>Total</th>
            <td mat-cell *matCellDef="let s">
              <span class="total-txt">Rs. {{ s.total | number:'1.0-0' }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let s">
              <button class="view-btn" (click)="viewSale(s)"><mat-icon>visibility</mat-icon></button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        @if (sales.length === 0) {
          <div class="empty-table">
            <mat-icon>receipt_long</mat-icon>
            <span>No sales found</span>
          </div>
        }
      </div>

      <!-- Sale Detail Dialog -->
      @if (selectedSale) {
        <div class="dialog-overlay" (click)="selectedSale = null">
          <div class="dialog-box" (click)="$event.stopPropagation()">
            <div class="dialog-header">
              <h3>{{ selectedSale.invoice_number }}</h3>
              <button class="close-btn" (click)="selectedSale = null"><mat-icon>close</mat-icon></button>
            </div>
            <div class="sale-detail">
              <div class="sale-meta">
                <div class="meta-item"><span>Date</span><strong>{{ formatDate(selectedSale.created_at) }}</strong></div>
                <div class="meta-item"><span>Cashier</span><strong>{{ selectedSale.cashier_name }}</strong></div>
                <div class="meta-item"><span>Payment</span><strong>{{ selectedSale.payment_method | titlecase }}</strong></div>
                @if (selectedSale.customer_name) {
                  <div class="meta-item"><span>Customer</span><strong>{{ selectedSale.customer_name }}</strong></div>
                }
              </div>
              <div class="sale-items-list">
                @for (item of selectedSale.items; track item.id) {
                  <div class="si-row">
                    <span class="si-name">{{ item.product_name }}</span>
                    <span class="si-qty">x{{ item.quantity }}</span>
                    <span class="si-price">Rs. {{ item.unit_price | number:'1.0-0' }}</span>
                    <span class="si-total">Rs. {{ item.subtotal | number:'1.0-0' }}</span>
                  </div>
                }
              </div>
              <div class="sale-summary">
                <div class="sum-row"><span>Subtotal</span><span>Rs. {{ selectedSale.subtotal | number:'1.0-0' }}</span></div>
                @if (selectedSale.discount_amount > 0) {
                  <div class="sum-row"><span>Discount</span><span class="text-danger">- Rs. {{ selectedSale.discount_amount | number:'1.0-0' }}</span></div>
                }
                <div class="sum-row total-sum"><span>TOTAL</span><span>Rs. {{ selectedSale.total | number:'1.0-0' }}</span></div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .sales-page { display: flex; flex-direction: column; gap: 20px; }
    .filters-bar { padding: 16px 20px; }
    .filter-row { display: flex; align-items: center; gap: 16px; }
    .date-range { display: flex; gap: 12px; }
    .date-field { display: flex; flex-direction: column; gap: 4px; }
    .date-field label { font-size: 11px; color: var(--text-muted); font-weight: 600; }
    .date-input { background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; color: var(--text-primary); font-size: 13px; outline: none; }
    .date-input:focus { border-color: var(--primary); }
    .filter-select { background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; color: var(--text-primary); font-size: 13px; outline: none; cursor: pointer; }
    .table-card { padding: 0; overflow: hidden; }
    .invoice-num { font-size: 13px; font-weight: 700; color: var(--primary-light); font-family: monospace; }
    .dt-text { font-size: 12px; color: var(--text-secondary); }
    .cashier-txt { font-size: 13px; color: var(--text-primary); }
    .total-txt { font-size: 14px; font-weight: 700; color: var(--success); }
    .view-btn { width: 32px; height: 32px; border: none; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; background: rgba(108,99,255,0.12); color: var(--primary-light); transition: var(--transition); }
    .view-btn:hover { background: rgba(108,99,255,0.25); }
    .view-btn mat-icon { font-size: 16px; }
    .empty-table { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 40px; color: var(--text-muted); }
    .empty-table mat-icon { font-size: 48px; opacity: 0.3; }
    .dialog-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; z-index: 1000; }
    .dialog-box { background: var(--bg-card); border: 1px solid var(--border); border-radius: 20px; width: 100%; max-width: 520px; box-shadow: 0 30px 60px rgba(0,0,0,0.5); overflow: hidden; max-height: 80vh; overflow-y: auto; }
    .dialog-header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--border); position: sticky; top: 0; background: var(--bg-card); }
    .dialog-header h3 { font-size: 16px; font-weight: 700; color: var(--primary-light); font-family: monospace; }
    .close-btn { background: none; border: none; cursor: pointer; color: var(--text-muted); display: flex; padding: 4px; border-radius: 6px; transition: var(--transition); }
    .close-btn:hover { color: var(--text-primary); }
    .sale-detail { padding: 20px 24px; display: flex; flex-direction: column; gap: 16px; }
    .sale-meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .meta-item { display: flex; flex-direction: column; gap: 2px; padding: 10px; background: rgba(255,255,255,0.03); border-radius: 8px; }
    .meta-item span { font-size: 11px; color: var(--text-muted); }
    .meta-item strong { font-size: 13px; color: var(--text-primary); }
    .sale-items-list { display: flex; flex-direction: column; gap: 8px; }
    .si-row { display: flex; align-items: center; gap: 12px; padding: 10px 12px; background: rgba(255,255,255,0.03); border-radius: 8px; }
    .si-name { flex: 1; font-size: 13px; color: var(--text-primary); }
    .si-qty { font-size: 12px; color: var(--text-muted); min-width: 30px; }
    .si-price { font-size: 12px; color: var(--text-secondary); min-width: 80px; text-align: right; }
    .si-total { font-size: 13px; font-weight: 600; color: var(--success); min-width: 80px; text-align: right; }
    .sale-summary { border-top: 1px solid var(--border); padding-top: 12px; display: flex; flex-direction: column; gap: 8px; }
    .sum-row { display: flex; justify-content: space-between; font-size: 13px; color: var(--text-secondary); }
    .total-sum { font-size: 16px; font-weight: 700; color: var(--text-primary); }
  `]
})
export class SalesComponent implements OnInit {
  sales: any[] = [];
  displayedColumns = ['invoice', 'datetime', 'cashier', 'items', 'payment', 'total', 'actions'];
  startDate = '';
  endDate = '';
  paymentFilter = '';
  selectedSale: any = null;

  constructor(private salesService: SalesService) {}

  ngOnInit() { this.loadSales(); }

  loadSales() {
    const params: any = { limit: 100 };
    if (this.startDate) params.start_date = this.startDate;
    if (this.endDate) params.end_date = this.endDate;
    if (this.paymentFilter) params.payment_method = this.paymentFilter;
    this.salesService.getSales(params).subscribe(res => this.sales = res.data);
  }

  viewSale(sale: any) {
    this.salesService.getSale(sale.id).subscribe(res => this.selectedSale = res.data);
  }

  paymentClass(pm: string): string {
    return { cash: 'badge-success', card: 'badge-primary', mobile: 'badge-info' }[pm] || 'badge-primary';
  }

  formatDate(dt: string): string {
    return new Date(dt).toLocaleString('en-LK');
  }
}
