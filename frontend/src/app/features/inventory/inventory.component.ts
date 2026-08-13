import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/data.service';

@Component({
  selector: 'app-inventory',
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, MatIconModule, MatButtonModule,
    MatTableModule, MatDialogModule, MatSnackBarModule, MatSelectModule,
    MatFormFieldModule, MatInputModule, MatChipsModule
  ],
  template: `
    <div class="inventory animate-fade-in">

      <!-- Header -->
      <div class="page-header">
        <div>
          <h2 class="page-title">Inventory Management</h2>
          <p class="page-subtitle">{{ products.length }} products total • {{ lowStockCount }} low stock</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" (click)="openProductDialog()" id="add-product-btn">
            <mat-icon>add</mat-icon>
            Add Product
          </button>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters-bar card">
        <div class="filter-search">
          <mat-icon>search</mat-icon>
          <input type="text" [(ngModel)]="searchQuery" (input)="applyFilter()" placeholder="Search products..." class="filter-input" id="inv-search" />
        </div>
        <div class="filter-selects">
          <select [(ngModel)]="filterCategory" (change)="applyFilter()" class="filter-select" id="inv-category-filter">
            <option [ngValue]="null">All Categories</option>
            @for (cat of categories; track cat.id) {
              <option [ngValue]="cat.id">{{ cat.name }}</option>
            }
          </select>
          <select [(ngModel)]="filterStock" (change)="applyFilter()" class="filter-select" id="inv-stock-filter">
            <option value="all">All Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
        </div>
      </div>

      <!-- Table -->
      <div class="card table-card">
        <table mat-table [dataSource]="filteredProducts" class="w-full">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Product</th>
            <td mat-cell *matCellDef="let p">
              <div class="prod-cell">
                <div class="prod-icon"><mat-icon>inventory_2</mat-icon></div>
                <div>
                  <span class="prod-name">{{ p.name }}</span>
                  <span class="prod-barcode">{{ p.barcode || 'No barcode' }}</span>
                </div>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="category">
            <th mat-header-cell *matHeaderCellDef>Category</th>
            <td mat-cell *matCellDef="let p">
              <span class="badge badge-primary">{{ p.category_name || 'Uncategorized' }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="price">
            <th mat-header-cell *matHeaderCellDef>Price</th>
            <td mat-cell *matCellDef="let p">
              <div>
                <span class="sell-price">Rs. {{ p.selling_price | number:'1.0-0' }}</span>
                <span class="buy-price">Cost: Rs. {{ p.purchase_price | number:'1.0-0' }}</span>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="stock">
            <th mat-header-cell *matHeaderCellDef>Stock</th>
            <td mat-cell *matCellDef="let p">
              <div class="stock-cell">
                <span class="stock-num" [class.stock-low]="p.stock <= p.min_stock && p.stock > 0" [class.stock-out]="p.stock === 0">
                  {{ p.stock }} {{ p.unit }}
                </span>
                @if (p.stock <= p.min_stock) {
                  <span class="badge" [class]="p.stock === 0 ? 'badge-danger' : 'badge-warning'">
                    {{ p.stock === 0 ? 'OUT' : 'LOW' }}
                  </span>
                }
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let p">
              <div class="action-btns">
                <button class="action-btn edit" (click)="openProductDialog(p)" title="Edit">
                  <mat-icon>edit</mat-icon>
                </button>
                <button class="action-btn stock" (click)="openStockDialog(p)" title="Update Stock">
                  <mat-icon>add_box</mat-icon>
                </button>
                <button class="action-btn delete" (click)="deleteProduct(p)" title="Delete">
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        @if (filteredProducts.length === 0) {
          <div class="empty-table">
            <mat-icon>inventory_2</mat-icon>
            <span>No products found</span>
          </div>
        }
      </div>

      <!-- Product Dialog -->
      @if (showProductDialog) {
        <div class="dialog-overlay" (click)="closeDialog()">
          <div class="dialog-box" (click)="$event.stopPropagation()">
            <div class="dialog-header">
              <h3>{{ editProduct ? 'Edit Product' : 'Add New Product' }}</h3>
              <button class="close-btn" (click)="closeDialog()"><mat-icon>close</mat-icon></button>
            </div>
            <form [formGroup]="productForm" (ngSubmit)="saveProduct()" class="dialog-form">
              <div class="form-grid">
                <div class="form-field full">
                  <label>Product Name *</label>
                  <input formControlName="name" placeholder="Product name" id="prod-name" />
                </div>
                <div class="form-field">
                  <label>Barcode</label>
                  <input formControlName="barcode" placeholder="Scan or enter barcode" id="prod-barcode" />
                </div>
                <div class="form-field">
                  <label>Category</label>
                  <select formControlName="category_id" id="prod-category">
                    <option [ngValue]="null">Select category</option>
                    @for (cat of categories; track cat.id) {
                      <option [ngValue]="cat.id">{{ cat.name }}</option>
                    }
                  </select>
                </div>
                <div class="form-field">
                  <label>Purchase Price (Rs.) *</label>
                  <input formControlName="purchase_price" type="number" min="0" id="prod-cost" />
                </div>
                <div class="form-field">
                  <label>Selling Price (Rs.) *</label>
                  <input formControlName="selling_price" type="number" min="0" id="prod-price" />
                </div>
                <div class="form-field">
                  <label>Stock Quantity</label>
                  <input formControlName="stock" type="number" min="0" id="prod-stock" />
                </div>
                <div class="form-field">
                  <label>Min Stock Alert</label>
                  <input formControlName="min_stock" type="number" min="0" id="prod-min-stock" />
                </div>
                <div class="form-field">
                  <label>Unit</label>
                  <select formControlName="unit" id="prod-unit">
                    <option value="pcs">Pieces (pcs)</option>
                    <option value="kg">Kilogram (kg)</option>
                    <option value="g">Gram (g)</option>
                    <option value="L">Litre (L)</option>
                    <option value="ml">Millilitre (ml)</option>
                    <option value="box">Box</option>
                    <option value="pack">Pack</option>
                  </select>
                </div>
              </div>
              <div class="dialog-actions">
                <button type="button" class="btn-cancel" (click)="closeDialog()">Cancel</button>
                <button type="submit" class="btn-save" [disabled]="productForm.invalid || saving">
                  {{ saving ? 'Saving...' : (editProduct ? 'Update Product' : 'Add Product') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Stock Update Dialog -->
      @if (showStockDialog && stockProduct) {
        <div class="dialog-overlay" (click)="closeStockDialog()">
          <div class="dialog-box small" (click)="$event.stopPropagation()">
            <div class="dialog-header">
              <h3>Update Stock: {{ stockProduct.name }}</h3>
              <button class="close-btn" (click)="closeStockDialog()"><mat-icon>close</mat-icon></button>
            </div>
            <div class="stock-dialog-body">
              <div class="current-stock">
                <span>Current Stock:</span>
                <strong>{{ stockProduct.stock }} {{ stockProduct.unit }}</strong>
              </div>
              <div class="stock-ops">
                <button class="op-btn add" [class.active]="stockOp === 'add'" (click)="stockOp = 'add'">
                  <mat-icon>add</mat-icon> Add
                </button>
                <button class="op-btn sub" [class.active]="stockOp === 'subtract'" (click)="stockOp = 'subtract'">
                  <mat-icon>remove</mat-icon> Remove
                </button>
                <button class="op-btn set" [class.active]="stockOp === 'set'" (click)="stockOp = 'set'">
                  <mat-icon>edit</mat-icon> Set
                </button>
              </div>
              <div class="qty-input-wrap">
                <label>Quantity</label>
                <input type="number" [(ngModel)]="stockQty" min="1" class="qty-input" id="stock-qty" />
              </div>
              <div class="stock-preview">
                New Stock: <strong>{{ previewStock }}</strong> {{ stockProduct.unit }}
              </div>
            </div>
            <div class="dialog-actions">
              <button class="btn-cancel" (click)="closeStockDialog()">Cancel</button>
              <button class="btn-save" (click)="updateStock()">Update Stock</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .inventory { display: flex; flex-direction: column; gap: 20px; }

    .header-actions { display: flex; gap: 10px; }

    .filters-bar {
      display: flex;
      gap: 16px;
      align-items: center;
      padding: 14px 20px;
    }

    .filter-search {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      background: rgba(255,255,255,0.04);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0 12px;
    }

    .filter-search mat-icon { color: var(--text-muted); }

    .filter-input {
      flex: 1;
      background: none; border: none; outline: none;
      color: var(--text-primary);
      font-size: 14px;
      padding: 10px 0;
    }

    .filter-selects { display: flex; gap: 10px; }

    .filter-select {
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px 12px;
      color: var(--text-primary);
      font-size: 13px;
      outline: none;
      cursor: pointer;
    }

    .table-card { padding: 0; overflow: hidden; }

    .prod-cell { display: flex; align-items: center; gap: 12px; }

    .prod-icon {
      width: 36px; height: 36px;
      background: rgba(108,99,255,0.1);
      border-radius: 8px;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }

    .prod-icon mat-icon { color: var(--primary-light); font-size: 18px; }

    .prod-name { display: block; font-size: 13px; font-weight: 600; color: var(--text-primary); }
    .prod-barcode { font-size: 11px; color: var(--text-muted); font-family: monospace; }

    .sell-price { display: block; font-size: 14px; font-weight: 700; color: var(--success); }
    .buy-price { font-size: 11px; color: var(--text-muted); }

    .stock-cell { display: flex; align-items: center; gap: 8px; }
    .stock-num { font-size: 13px; font-weight: 600; color: var(--text-primary); }
    .stock-low { color: var(--warning) !important; }
    .stock-out { color: var(--danger) !important; }

    .action-btns { display: flex; gap: 6px; }

    .action-btn {
      width: 32px; height: 32px;
      border: none; border-radius: 6px;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: var(--transition);
    }

    .action-btn mat-icon { font-size: 16px; }

    .action-btn.edit { background: rgba(108,99,255,0.12); color: var(--primary-light); }
    .action-btn.edit:hover { background: rgba(108,99,255,0.25); }
    .action-btn.stock { background: rgba(76,175,130,0.12); color: var(--success); }
    .action-btn.stock:hover { background: rgba(76,175,130,0.25); }
    .action-btn.delete { background: rgba(255,82,82,0.12); color: var(--danger); }
    .action-btn.delete:hover { background: rgba(255,82,82,0.25); }

    .empty-table {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 40px;
      color: var(--text-muted);
    }

    .empty-table mat-icon { font-size: 48px; opacity: 0.3; }

    /* Dialog */
    .dialog-overlay {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.7);
      backdrop-filter: blur(6px);
      display: flex; align-items: center; justify-content: center;
      z-index: 1000;
      animation: fadeInUp 0.25s ease;
    }

    .dialog-box {
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: 20px;
      width: 100%;
      max-width: 600px;
      box-shadow: 0 30px 60px rgba(0,0,0,0.5);
      overflow: hidden;
    }

    .dialog-box.small { max-width: 400px; }

    .dialog-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 24px;
      border-bottom: 1px solid var(--border);
    }

    .dialog-header h3 { font-size: 16px; font-weight: 700; color: var(--text-primary); }

    .close-btn {
      background: none; border: none; cursor: pointer;
      color: var(--text-muted); display: flex;
      padding: 4px; border-radius: 6px;
      transition: var(--transition);
    }

    .close-btn:hover { color: var(--text-primary); background: rgba(255,255,255,0.05); }

    .dialog-form { padding: 24px; }

    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 24px;
    }

    .form-field { display: flex; flex-direction: column; gap: 6px; }
    .form-field.full { grid-column: 1 / -1; }

    .form-field label {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .form-field input, .form-field select {
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 12px;
      color: var(--text-primary);
      font-size: 13px;
      outline: none;
      transition: var(--transition);
      font-family: 'Inter', sans-serif;
    }

    .form-field input:focus, .form-field select:focus {
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(108,99,255,0.15);
    }

    .dialog-actions {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
      padding: 16px 24px;
      border-top: 1px solid var(--border);
      background: rgba(0,0,0,0.1);
    }

    .btn-cancel {
      padding: 10px 20px;
      background: rgba(255,255,255,0.06);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text-secondary);
      font-size: 13px;
      font-family: 'Inter', sans-serif;
      cursor: pointer;
      transition: var(--transition);
    }

    .btn-cancel:hover { background: rgba(255,255,255,0.1); }

    .btn-save {
      padding: 10px 24px;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      border: none;
      border-radius: 8px;
      color: white;
      font-size: 13px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      cursor: pointer;
      transition: var(--transition);
    }

    .btn-save:hover:not(:disabled) { transform: translateY(-1px); }
    .btn-save:disabled { opacity: 0.6; cursor: not-allowed; }

    /* Stock Dialog */
    .stock-dialog-body { padding: 20px 24px; display: flex; flex-direction: column; gap: 16px; }

    .current-stock {
      display: flex;
      justify-content: space-between;
      padding: 12px 16px;
      background: rgba(255,255,255,0.04);
      border-radius: 8px;
      border: 1px solid var(--border);
      font-size: 14px;
      color: var(--text-secondary);
    }

    .current-stock strong { color: var(--text-primary); font-size: 16px; }

    .stock-ops { display: flex; gap: 8px; }

    .op-btn {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 10px;
      border: 1px solid var(--border);
      border-radius: 8px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      transition: var(--transition);
    }

    .op-btn.add { background: rgba(76,175,130,0.08); color: var(--success); }
    .op-btn.add.active { background: rgba(76,175,130,0.2); border-color: var(--success); }
    .op-btn.sub { background: rgba(255,82,82,0.08); color: var(--danger); }
    .op-btn.sub.active { background: rgba(255,82,82,0.2); border-color: var(--danger); }
    .op-btn.set { background: rgba(108,99,255,0.08); color: var(--primary-light); }
    .op-btn.set.active { background: rgba(108,99,255,0.2); border-color: var(--primary); }

    .qty-input-wrap { display: flex; flex-direction: column; gap: 6px; }
    .qty-input-wrap label { font-size: 12px; color: var(--text-muted); font-weight: 600; }

    .qty-input {
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 10px 14px;
      color: var(--text-primary);
      font-size: 16px;
      font-weight: 600;
      outline: none;
      width: 100%;
    }

    .qty-input:focus { border-color: var(--primary); }

    .stock-preview {
      padding: 10px 14px;
      background: rgba(108,99,255,0.08);
      border: 1px solid rgba(108,99,255,0.2);
      border-radius: 8px;
      font-size: 14px;
      color: var(--text-secondary);
    }

    .stock-preview strong { color: var(--primary-light); font-size: 16px; }
  `]
})
export class InventoryComponent implements OnInit {
  products: any[] = [];
  filteredProducts: any[] = [];
  categories: any[] = [];
  displayedColumns = ['name', 'category', 'price', 'stock', 'actions'];

  searchQuery = '';
  filterCategory: number | null = null;
  filterStock = 'all';

  showProductDialog = false;
  productForm!: FormGroup;
  editProduct: any = null;
  saving = false;

  showStockDialog = false;
  stockProduct: any = null;
  stockOp: 'add' | 'subtract' | 'set' = 'add';
  stockQty = 1;

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private fb: FormBuilder,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    this.loadData();
    this.initForm();
  }

  initForm(product?: any) {
    this.productForm = this.fb.group({
      name: [product?.name || '', Validators.required],
      barcode: [product?.barcode || ''],
      category_id: [product?.category_id || null],
      purchase_price: [product?.purchase_price || 0, [Validators.required, Validators.min(0)]],
      selling_price: [product?.selling_price || 0, [Validators.required, Validators.min(0.01)]],
      stock: [product?.stock || 0, Validators.min(0)],
      min_stock: [product?.min_stock || 5, Validators.min(0)],
      unit: [product?.unit || 'pcs'],
    });
  }

  loadData() {
    this.productService.getProducts().subscribe(res => {
      this.products = res.data;
      this.applyFilter();
    });
    this.categoryService.getCategories().subscribe(res => this.categories = res.data);
  }

  applyFilter() {
    this.filteredProducts = this.products.filter(p => {
      const matchSearch = !this.searchQuery || p.name.toLowerCase().includes(this.searchQuery.toLowerCase()) || (p.barcode && p.barcode.includes(this.searchQuery));
      const matchCat = this.filterCategory === null || p.category_id === this.filterCategory;
      const matchStock = this.filterStock === 'all' || (this.filterStock === 'low' && p.stock <= p.min_stock && p.stock > 0) || (this.filterStock === 'out' && p.stock === 0);
      return matchSearch && matchCat && matchStock;
    });
  }

  get lowStockCount(): number {
    return this.products.filter(p => p.stock <= p.min_stock).length;
  }

  openProductDialog(product?: any) {
    this.editProduct = product || null;
    this.initForm(product);
    this.showProductDialog = true;
  }

  closeDialog() {
    this.showProductDialog = false;
    this.editProduct = null;
  }

  saveProduct() {
    if (this.productForm.invalid) { this.productForm.markAllAsTouched(); return; }
    this.saving = true;
    const data = this.productForm.value;

    const req = this.editProduct
      ? this.productService.updateProduct(this.editProduct.id, data)
      : this.productService.createProduct(data);

    req.subscribe({
      next: () => {
        this.saving = false;
        this.closeDialog();
        this.loadData();
        this.snackBar.open(this.editProduct ? 'Product updated!' : 'Product added!', 'OK', { duration: 2000 });
      },
      error: (err) => {
        this.saving = false;
        this.snackBar.open(err.error?.message || 'Error saving product', 'OK', { duration: 2500 });
      }
    });
  }

  deleteProduct(product: any) {
    if (!confirm(`Delete "${product.name}"?`)) return;
    this.productService.deleteProduct(product.id).subscribe({
      next: () => {
        this.loadData();
        this.snackBar.open('Product deleted', 'OK', { duration: 2000 });
      }
    });
  }

  openStockDialog(product: any) {
    this.stockProduct = product;
    this.stockOp = 'add';
    this.stockQty = 1;
    this.showStockDialog = true;
  }

  closeStockDialog() {
    this.showStockDialog = false;
    this.stockProduct = null;
  }

  get previewStock(): number {
    if (!this.stockProduct) return 0;
    if (this.stockOp === 'add') return this.stockProduct.stock + (this.stockQty || 0);
    if (this.stockOp === 'subtract') return Math.max(0, this.stockProduct.stock - (this.stockQty || 0));
    return this.stockQty || 0;
  }

  updateStock() {
    this.productService.updateStock(this.stockProduct.id, this.stockQty, this.stockOp).subscribe({
      next: () => {
        this.closeStockDialog();
        this.loadData();
        this.snackBar.open('Stock updated!', 'OK', { duration: 2000 });
      }
    });
  }
}
