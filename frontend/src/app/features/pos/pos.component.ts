import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { ProductService } from '../../core/services/product.service';
import { SalesService } from '../../core/services/sales.service';
import { CategoryService } from '../../core/services/data.service';

interface CartItem {
  product_id: number;
  name: string;
  barcode: string;
  price: number;
  quantity: number;
  subtotal: number;
}

@Component({
  selector: 'app-pos',
  imports: [
    CommonModule, FormsModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatSnackBarModule, MatDialogModule
  ],
  template: `
    <div class="pos-layout animate-fade-in">

      <!-- LEFT: Products Panel -->
      <div class="products-panel">
        <!-- Search Bar -->
        <div class="search-bar">
          <mat-icon>search</mat-icon>
          <input
            type="text"
            [(ngModel)]="searchQuery"
            (input)="searchProducts()"
            placeholder="Search products or scan barcode..."
            class="search-input"
            id="pos-search"
            autofocus
          />
          @if (searchQuery) {
            <button class="clear-btn" (click)="searchQuery=''; loadProducts()">
              <mat-icon>close</mat-icon>
            </button>
          }
        </div>

        <!-- Category Filter -->
        <div class="cat-filter">
          <button
            class="cat-btn"
            [class.active]="selectedCategory === null"
            (click)="filterByCategory(null)"
          >All</button>
          @for (cat of categories; track cat.id) {
            <button
              class="cat-btn"
              [class.active]="selectedCategory === cat.id"
              (click)="filterByCategory(cat.id)"
            >{{ cat.name }}</button>
          }
        </div>

        <!-- Products Grid -->
        <div class="products-grid">
          @if (loading) {
            <div class="loading-grid">
              @for (i of [1,2,3,4,5,6,7,8]; track i) {
                <div class="product-skeleton"></div>
              }
            </div>
          }
          @for (product of filteredProducts; track product.id) {
            <div
              class="product-card"
              [class.out-of-stock]="product.stock === 0"
              (click)="addToCart(product)"
            >
              <div class="product-img">
                <mat-icon>{{ getCategoryIcon(product.category_name) }}</mat-icon>
              </div>
              <div class="product-info">
                <span class="product-name">{{ product.name }}</span>
                <span class="product-price">Rs. {{ product.selling_price | number:'1.0-0' }}</span>
                <span class="product-stock" [class.low]="product.stock <= product.min_stock">
                  {{ product.stock }} {{ product.unit }}
                </span>
              </div>
              @if (product.stock === 0) {
                <div class="out-badge">OUT</div>
              }
            </div>
          }
          @if (!loading && filteredProducts.length === 0) {
            <div class="no-products">
              <mat-icon>search_off</mat-icon>
              <span>No products found</span>
            </div>
          }
        </div>
      </div>

      <!-- RIGHT: Cart Panel -->
      <div class="cart-panel">
        <div class="cart-header">
          <h2 class="cart-title">
            <mat-icon>shopping_cart</mat-icon>
            Current Order
          </h2>
          @if (cart.length > 0) {
            <button class="clear-cart-btn" (click)="clearCart()">
              <mat-icon>delete_sweep</mat-icon>
              Clear
            </button>
          }
        </div>

        <!-- Cart Items -->
        <div class="cart-items">
          @if (cart.length === 0) {
            <div class="empty-cart">
              <mat-icon>shopping_cart</mat-icon>
              <span>Cart is empty</span>
              <small>Click products to add them</small>
            </div>
          }
          @for (item of cart; track item.product_id) {
            <div class="cart-item">
              <div class="cart-item-info">
                <span class="cart-item-name">{{ item.name }}</span>
                <span class="cart-item-price">Rs. {{ item.price | number:'1.0-0' }} each</span>
              </div>
              <div class="cart-item-controls">
                <button class="qty-btn" (click)="decreaseQty(item)">
                  <mat-icon>remove</mat-icon>
                </button>
                <span class="qty-display">{{ item.quantity }}</span>
                <button class="qty-btn" (click)="increaseQty(item)">
                  <mat-icon>add</mat-icon>
                </button>
              </div>
              <span class="cart-item-total">Rs. {{ item.subtotal | number:'1.0-0' }}</span>
              <button class="remove-btn" (click)="removeFromCart(item)">
                <mat-icon>close</mat-icon>
              </button>
            </div>
          }
        </div>

        <!-- Totals -->
        <div class="cart-totals">
          <div class="total-row">
            <span>Subtotal</span>
            <span>Rs. {{ subtotal | number:'1.0-0' }}</span>
          </div>
          <div class="total-row discount-row">
            <span>Discount</span>
            <div class="discount-input-wrap">
              <span>Rs.</span>
              <input type="number" [(ngModel)]="discount" min="0" [max]="subtotal" class="discount-input" id="pos-discount" />
            </div>
          </div>
          <div class="total-row total-final">
            <span>TOTAL</span>
            <span class="total-amount">Rs. {{ total | number:'1.0-0' }}</span>
          </div>
        </div>

        <!-- Payment -->
        <div class="payment-section">
          <label class="pay-label">Payment Method</label>
          <div class="payment-methods">
            @for (pm of paymentMethods; track pm.value) {
              <button
                class="pm-btn"
                [class.active]="paymentMethod === pm.value"
                (click)="paymentMethod = pm.value"
              >
                <mat-icon>{{ pm.icon }}</mat-icon>
                {{ pm.label }}
              </button>
            }
          </div>

          @if (paymentMethod === 'cash') {
            <div class="cash-section">
              <div class="cash-row">
                <label>Cash Received</label>
                <div class="cash-input-wrap">
                  <span>Rs.</span>
                  <input type="number" [(ngModel)]="cashReceived" min="0" class="cash-input" id="pos-cash" />
                </div>
              </div>
              @if (cashReceived >= total && total > 0) {
                <div class="change-display">
                  <span>Change</span>
                  <span class="change-amount">Rs. {{ (cashReceived - total) | number:'1.0-0' }}</span>
                </div>
              }
            </div>
          }
        </div>

        <!-- Checkout Button -->
        <button
          class="checkout-btn"
          (click)="checkout()"
          [disabled]="cart.length === 0 || processing"
          id="pos-checkout"
        >
          @if (processing) {
            <mat-icon class="spin-icon">autorenew</mat-icon>
            Processing...
          } @else {
            <mat-icon>check_circle</mat-icon>
            Checkout — Rs. {{ total | number:'1.0-0' }}
          }
        </button>
      </div>
    </div>

    <!-- Receipt Modal -->
    @if (showReceipt && lastSale) {
      <div class="receipt-overlay" (click)="closeReceipt()">
        <div class="receipt-modal" (click)="$event.stopPropagation()">
          <div class="receipt no-print" id="receipt-content">
            <div class="receipt-header">
              <h2>SuperMart POS</h2>
              <p>Point of Sale</p>
              <p class="receipt-inv">{{ lastSale.invoice_number }}</p>
              <p class="receipt-date">{{ formatDate(lastSale.created_at) }}</p>
            </div>
            <div class="receipt-divider">- - - - - - - - - - - - - - -</div>
            <div class="receipt-items">
              @for (item of lastSale.items; track item.id) {
                <div class="receipt-item">
                  <span class="ri-name">{{ item.product_name }}</span>
                  <span class="ri-qty">x{{ item.quantity }}</span>
                  <span class="ri-price">Rs. {{ item.subtotal | number:'1.0-0' }}</span>
                </div>
              }
            </div>
            <div class="receipt-divider">- - - - - - - - - - - - - - -</div>
            <div class="receipt-totals">
              <div class="rt-row"><span>Subtotal</span><span>Rs. {{ lastSale.subtotal | number:'1.0-0' }}</span></div>
              @if (lastSale.discount_amount > 0) {
                <div class="rt-row"><span>Discount</span><span>- Rs. {{ lastSale.discount_amount | number:'1.0-0' }}</span></div>
              }
              <div class="rt-row total-rt"><span>TOTAL</span><span>Rs. {{ lastSale.total | number:'1.0-0' }}</span></div>
              @if (lastSale.payment_method === 'cash') {
                <div class="rt-row"><span>Cash</span><span>Rs. {{ lastSale.amount_tendered | number:'1.0-0' }}</span></div>
                <div class="rt-row"><span>Change</span><span>Rs. {{ lastSale.change_amount | number:'1.0-0' }}</span></div>
              }
            </div>
            <div class="receipt-divider">- - - - - - - - - - - - - - -</div>
            <p class="receipt-thanks">Thank you for your purchase!</p>
            <p class="receipt-cashier">Served by: {{ lastSale.cashier_name }}</p>
          </div>
          <div class="receipt-actions">
            <button class="btn-print" (click)="printReceipt()">
              <mat-icon>print</mat-icon> Print Receipt
            </button>
            <button class="btn-new-sale" (click)="closeReceipt()">
              <mat-icon>add_shopping_cart</mat-icon> New Sale
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .pos-layout {
      display: grid;
      grid-template-columns: 1fr 380px;
      gap: 20px;
      height: calc(100vh - var(--header-height) - 48px);
    }

    /* Products Panel */
    .products-panel {
      display: flex;
      flex-direction: column;
      gap: 14px;
      overflow: hidden;
    }

    .search-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 0 16px;
      transition: var(--transition);
    }

    .search-bar:focus-within {
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(108,99,255,0.15);
    }

    .search-bar mat-icon { color: var(--text-muted); }

    .search-input {
      flex: 1;
      background: none;
      border: none;
      outline: none;
      color: var(--text-primary);
      font-size: 14px;
      font-family: 'Inter', sans-serif;
      padding: 14px 0;
    }

    .search-input::placeholder { color: var(--text-muted); }

    .clear-btn {
      background: none; border: none; cursor: pointer;
      color: var(--text-muted); display: flex;
      transition: var(--transition);
    }

    .clear-btn:hover { color: var(--text-primary); }

    .cat-filter {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .cat-btn {
      padding: 6px 14px;
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--border);
      border-radius: 20px;
      color: var(--text-secondary);
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: var(--transition);
    }

    .cat-btn.active {
      background: var(--primary);
      border-color: var(--primary);
      color: white;
      box-shadow: 0 3px 10px rgba(108,99,255,0.3);
    }

    .cat-btn:hover:not(.active) { border-color: var(--primary); color: var(--primary-light); }

    .products-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
      gap: 12px;
      overflow-y: auto;
      padding-right: 4px;
    }

    .product-card {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 16px;
      cursor: pointer;
      transition: var(--transition);
      position: relative;
      text-align: center;
    }

    .product-card:hover:not(.out-of-stock) {
      border-color: var(--primary);
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(108,99,255,0.2);
    }

    .product-card.out-of-stock {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .product-img {
      width: 48px; height: 48px;
      background: rgba(108,99,255,0.1);
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 10px;
    }

    .product-img mat-icon { color: var(--primary-light); font-size: 24px; }

    .product-name { display: block; font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }
    .product-price { display: block; font-size: 15px; font-weight: 800; color: var(--success); margin-bottom: 4px; }
    .product-stock { font-size: 11px; color: var(--text-muted); }
    .product-stock.low { color: var(--warning); }

    .out-badge {
      position: absolute;
      top: 8px; right: 8px;
      background: var(--danger);
      color: white;
      font-size: 9px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
    }

    .loading-grid, .no-products {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      color: var(--text-muted);
      padding: 40px;
    }

    .product-skeleton {
      height: 120px;
      background: linear-gradient(90deg, var(--bg-card) 25%, rgba(255,255,255,0.04) 50%, var(--bg-card) 75%);
      background-size: 200% 100%;
      animation: shimmer 1.5s infinite;
      border-radius: var(--radius);
    }

    @keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

    /* Cart Panel */
    .cart-panel {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .cart-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid var(--border);
    }

    .cart-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .cart-title mat-icon { color: var(--primary-light); }

    .clear-cart-btn {
      display: flex; align-items: center; gap: 4px;
      background: rgba(255,82,82,0.1);
      border: 1px solid rgba(255,82,82,0.2);
      border-radius: 6px;
      padding: 4px 10px;
      color: var(--danger);
      font-size: 12px;
      cursor: pointer;
      transition: var(--transition);
    }

    .clear-cart-btn:hover { background: rgba(255,82,82,0.2); }
    .clear-cart-btn mat-icon { font-size: 16px; }

    .cart-items {
      flex: 1;
      overflow-y: auto;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .empty-cart {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      color: var(--text-muted);
      padding: 40px 0;
    }

    .empty-cart mat-icon { font-size: 48px; opacity: 0.3; }
    .empty-cart span { font-size: 14px; }
    .empty-cart small { font-size: 12px; opacity: 0.6; }

    .cart-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px;
      background: rgba(255,255,255,0.03);
      border: 1px solid var(--border);
      border-radius: 8px;
    }

    .cart-item-info { flex: 1; overflow: hidden; }
    .cart-item-name { display: block; font-size: 13px; font-weight: 500; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cart-item-price { font-size: 11px; color: var(--text-muted); }

    .cart-item-controls {
      display: flex;
      align-items: center;
      gap: 6px;
      background: rgba(255,255,255,0.05);
      border-radius: 6px;
      padding: 2px;
    }

    .qty-btn {
      width: 24px; height: 24px;
      background: rgba(108,99,255,0.15);
      border: none;
      border-radius: 4px;
      cursor: pointer;
      color: var(--primary-light);
      display: flex; align-items: center; justify-content: center;
      transition: var(--transition);
    }

    .qty-btn:hover { background: rgba(108,99,255,0.3); }
    .qty-btn mat-icon { font-size: 16px; }

    .qty-display {
      width: 28px;
      text-align: center;
      font-size: 13px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .cart-item-total {
      font-size: 14px;
      font-weight: 700;
      color: var(--success);
      min-width: 70px;
      text-align: right;
    }

    .remove-btn {
      background: none;
      border: none;
      cursor: pointer;
      color: var(--text-muted);
      display: flex;
      transition: var(--transition);
      padding: 2px;
      border-radius: 4px;
    }

    .remove-btn:hover { color: var(--danger); background: rgba(255,82,82,0.1); }
    .remove-btn mat-icon { font-size: 16px; }

    /* Totals */
    .cart-totals {
      padding: 12px 16px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .total-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13px;
      color: var(--text-secondary);
    }

    .discount-row { align-items: center; }

    .discount-input-wrap {
      display: flex;
      align-items: center;
      gap: 4px;
      color: var(--text-muted);
      font-size: 12px;
    }

    .discount-input {
      width: 80px;
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 4px 8px;
      color: var(--text-primary);
      font-size: 13px;
      outline: none;
      text-align: right;
    }

    .discount-input:focus { border-color: var(--primary); }

    .total-final {
      font-size: 15px;
      font-weight: 700;
      color: var(--text-primary);
      padding-top: 8px;
      border-top: 1px dashed var(--border);
    }

    .total-amount {
      font-size: 20px;
      font-weight: 800;
      color: var(--primary-light);
    }

    /* Payment */
    .payment-section {
      padding: 12px 16px;
      border-top: 1px solid var(--border);
    }

    .pay-label { font-size: 11px; color: var(--text-muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.8px; display: block; margin-bottom: 8px; }

    .payment-methods { display: flex; gap: 8px; margin-bottom: 12px; }

    .pm-btn {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 8px 4px;
      background: rgba(255,255,255,0.04);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text-secondary);
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      transition: var(--transition);
    }

    .pm-btn mat-icon { font-size: 20px; }

    .pm-btn.active {
      background: rgba(108,99,255,0.15);
      border-color: var(--primary);
      color: var(--primary-light);
    }

    .pm-btn:hover:not(.active) { border-color: rgba(108,99,255,0.3); color: var(--text-primary); }

    .cash-section { display: flex; flex-direction: column; gap: 8px; }

    .cash-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13px;
      color: var(--text-secondary);
    }

    .cash-input-wrap { display: flex; align-items: center; gap: 4px; color: var(--text-muted); font-size: 12px; }

    .cash-input {
      width: 100px;
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 6px 10px;
      color: var(--text-primary);
      font-size: 14px;
      font-weight: 600;
      outline: none;
      text-align: right;
    }

    .cash-input:focus { border-color: var(--primary); }

    .change-display {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 12px;
      background: rgba(76,175,130,0.1);
      border: 1px solid rgba(76,175,130,0.2);
      border-radius: 8px;
      font-size: 13px;
      color: var(--success);
      font-weight: 600;
    }

    .change-amount { font-size: 16px; font-weight: 800; }

    /* Checkout */
    .checkout-btn {
      margin: 12px 16px 16px;
      padding: 16px;
      background: linear-gradient(135deg, var(--success), #388e5a);
      border: none;
      border-radius: var(--radius);
      color: white;
      font-size: 16px;
      font-weight: 700;
      font-family: 'Inter', sans-serif;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      transition: var(--transition);
      box-shadow: 0 6px 20px rgba(76,175,130,0.3);
    }

    .checkout-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 10px 28px rgba(76,175,130,0.45);
    }

    .checkout-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

    .spin-icon { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    /* Receipt */
    .receipt-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.8);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      animation: fadeInUp 0.3s ease;
    }

    .receipt-modal {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 20px;
      width: 340px;
      overflow: hidden;
      box-shadow: 0 30px 60px rgba(0,0,0,0.5);
    }

    .receipt {
      padding: 24px;
      font-family: 'Courier New', monospace;
      font-size: 13px;
    }

    .receipt-header { text-align: center; margin-bottom: 12px; }
    .receipt-header h2 { font-size: 18px; font-weight: 800; color: var(--text-primary); }
    .receipt-header p { color: var(--text-muted); font-size: 12px; }
    .receipt-inv { color: var(--primary-light) !important; font-weight: 700 !important; margin-top: 4px; }
    .receipt-date { font-size: 11px !important; }

    .receipt-divider { color: var(--text-muted); font-size: 11px; text-align: center; margin: 10px 0; }

    .receipt-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
      color: var(--text-primary);
    }

    .ri-name { flex: 1; font-size: 12px; }
    .ri-qty { color: var(--text-muted); min-width: 30px; }
    .ri-price { min-width: 80px; text-align: right; }

    .receipt-totals { display: flex; flex-direction: column; gap: 6px; }

    .rt-row {
      display: flex;
      justify-content: space-between;
      color: var(--text-secondary);
      font-size: 12px;
    }

    .total-rt {
      font-size: 16px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .receipt-thanks { text-align: center; color: var(--success); font-size: 12px; margin-top: 12px; font-weight: 600; }
    .receipt-cashier { text-align: center; color: var(--text-muted); font-size: 11px; margin-top: 4px; }

    .receipt-actions {
      display: flex;
      gap: 8px;
      padding: 16px;
      border-top: 1px solid var(--border);
      background: rgba(0,0,0,0.2);
    }

    .btn-print, .btn-new-sale {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 12px;
      border: none;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      cursor: pointer;
      transition: var(--transition);
    }

    .btn-print {
      background: rgba(255,255,255,0.08);
      color: var(--text-primary);
      border: 1px solid var(--border);
    }

    .btn-print:hover { background: rgba(255,255,255,0.12); }

    .btn-new-sale {
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      color: white;
      box-shadow: 0 4px 12px rgba(108,99,255,0.3);
    }

    .btn-new-sale:hover { transform: translateY(-1px); }
  `]
})
export class PosComponent implements OnInit {
  products: any[] = [];
  filteredProducts: any[] = [];
  categories: any[] = [];
  cart: CartItem[] = [];
  searchQuery = '';
  selectedCategory: number | null = null;
  loading = true;
  processing = false;
  discount = 0;
  paymentMethod = 'cash';
  cashReceived = 0;
  showReceipt = false;
  lastSale: any = null;

  paymentMethods = [
    { value: 'cash', label: 'Cash', icon: 'payments' },
    { value: 'card', label: 'Card', icon: 'credit_card' },
    { value: 'mobile', label: 'Mobile', icon: 'phone_android' },
  ];

  constructor(
    private productService: ProductService,
    private salesService: SalesService,
    private categoryService: CategoryService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    this.loadProducts();
    this.loadCategories();
  }

  loadProducts() {
    this.loading = true;
    this.productService.getProducts().subscribe({
      next: (res) => {
        this.products = res.data;
        this.applyFilter();
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  loadCategories() {
    this.categoryService.getCategories().subscribe({
      next: (res) => this.categories = res.data
    });
  }

  searchProducts() {
    this.applyFilter();
  }

  filterByCategory(id: number | null) {
    this.selectedCategory = id;
    this.applyFilter();
  }

  applyFilter() {
    this.filteredProducts = this.products.filter(p => {
      const matchSearch = !this.searchQuery ||
        p.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        (p.barcode && p.barcode.includes(this.searchQuery));
      const matchCat = this.selectedCategory === null || p.category_id === this.selectedCategory;
      return matchSearch && matchCat;
    });
  }

  addToCart(product: any) {
    if (product.stock === 0) return;

    const existing = this.cart.find(i => i.product_id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        this.snackBar.open(`Only ${product.stock} ${product.unit} available`, 'OK', { duration: 2000 });
        return;
      }
      existing.quantity++;
      existing.subtotal = existing.price * existing.quantity;
    } else {
      this.cart.push({
        product_id: product.id,
        name: product.name,
        barcode: product.barcode,
        price: product.selling_price,
        quantity: 1,
        subtotal: product.selling_price
      });
    }
  }

  increaseQty(item: CartItem) {
    const product = this.products.find(p => p.id === item.product_id);
    if (product && item.quantity >= product.stock) {
      this.snackBar.open('Maximum stock reached', 'OK', { duration: 1500 });
      return;
    }
    item.quantity++;
    item.subtotal = item.price * item.quantity;
  }

  decreaseQty(item: CartItem) {
    if (item.quantity === 1) { this.removeFromCart(item); return; }
    item.quantity--;
    item.subtotal = item.price * item.quantity;
  }

  removeFromCart(item: CartItem) {
    this.cart = this.cart.filter(i => i.product_id !== item.product_id);
  }

  clearCart() {
    this.cart = [];
    this.discount = 0;
    this.cashReceived = 0;
  }

  get subtotal(): number {
    return this.cart.reduce((sum, i) => sum + i.subtotal, 0);
  }

  get total(): number {
    return Math.max(0, this.subtotal - (this.discount || 0));
  }

  checkout() {
    if (this.cart.length === 0) return;
    if (this.paymentMethod === 'cash' && this.cashReceived < this.total) {
      this.snackBar.open('Cash received is less than total!', 'OK', { duration: 2500 });
      return;
    }

    this.processing = true;
    const saleData = {
      items: this.cart.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
      discount_amount: this.discount || 0,
      payment_method: this.paymentMethod,
      amount_tendered: this.paymentMethod === 'cash' ? this.cashReceived : this.total,
    };

    this.salesService.createSale(saleData).subscribe({
      next: (res) => {
        this.processing = false;
        this.lastSale = res.data;
        this.showReceipt = true;
        this.clearCart();
        this.loadProducts(); // refresh stock
      },
      error: (err) => {
        this.processing = false;
        this.snackBar.open(err.error?.message || 'Checkout failed!', 'OK', { duration: 3000 });
      }
    });
  }

  closeReceipt() {
    this.showReceipt = false;
    this.lastSale = null;
    this.discount = 0;
    this.cashReceived = 0;
  }

  printReceipt() {
    window.print();
  }

  getCategoryIcon(cat: string): string {
    const icons: Record<string, string> = {
      'Food & Beverages': 'restaurant',
      'Electronics': 'devices',
      'Clothing': 'checkroom',
      'Household': 'home',
      'Stationery': 'edit_note',
    };
    return icons[cat] || 'inventory_2';
  }

  formatDate(dt: string): string {
    return new Date(dt).toLocaleString('en-LK');
  }
}
