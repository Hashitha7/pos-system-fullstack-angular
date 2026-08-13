import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { CustomerService } from '../../core/services/data.service';

@Component({
  selector: 'app-customers',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatIconModule, MatTableModule, MatSnackBarModule],
  template: `
    <div class="customers animate-fade-in">
      <div class="page-header">
        <div>
          <h2 class="page-title">Customer Management</h2>
          <p class="page-subtitle">{{ customers.length }} registered customers</p>
        </div>
        <button class="btn btn-primary" (click)="openDialog()" id="add-customer-btn">
          <mat-icon>person_add</mat-icon> Add Customer
        </button>
      </div>

      <div class="filters-bar card">
        <div class="filter-search">
          <mat-icon>search</mat-icon>
          <input type="text" [(ngModel)]="searchQuery" (input)="loadCustomers()" placeholder="Search by name, phone, email..." class="filter-input" id="cust-search" />
        </div>
      </div>

      <div class="card table-card">
        <table mat-table [dataSource]="customers" class="w-full">
          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Customer</th>
            <td mat-cell *matCellDef="let c">
              <div class="cust-cell">
                <div class="cust-avatar">{{ c.name.charAt(0).toUpperCase() }}</div>
                <div>
                  <span class="cust-name">{{ c.name }}</span>
                  <span class="cust-email">{{ c.email || 'No email' }}</span>
                </div>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="phone">
            <th mat-header-cell *matHeaderCellDef>Phone</th>
            <td mat-cell *matCellDef="let c">
              <span class="phone-txt">{{ c.phone || '—' }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="address">
            <th mat-header-cell *matHeaderCellDef>Address</th>
            <td mat-cell *matCellDef="let c">
              <span class="addr-txt">{{ c.address || '—' }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="purchases">
            <th mat-header-cell *matHeaderCellDef>Total Spent</th>
            <td mat-cell *matCellDef="let c">
              <span class="purchase-amt">Rs. {{ (c.total_purchases || 0) | number:'1.0-0' }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let c">
              <div class="action-btns">
                <button class="action-btn edit" (click)="openDialog(c)"><mat-icon>edit</mat-icon></button>
                <button class="action-btn delete" (click)="deleteCustomer(c)"><mat-icon>delete</mat-icon></button>
              </div>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        @if (customers.length === 0) {
          <div class="empty-table">
            <mat-icon>people</mat-icon>
            <span>No customers found</span>
          </div>
        }
      </div>

      @if (showDialog) {
        <div class="dialog-overlay" (click)="closeDialog()">
          <div class="dialog-box" (click)="$event.stopPropagation()">
            <div class="dialog-header">
              <h3>{{ editCustomer ? 'Edit Customer' : 'Add Customer' }}</h3>
              <button class="close-btn" (click)="closeDialog()"><mat-icon>close</mat-icon></button>
            </div>
            <form [formGroup]="form" (ngSubmit)="save()" class="dialog-form">
              <div class="form-grid">
                <div class="form-field full">
                  <label>Full Name *</label>
                  <input formControlName="name" placeholder="Customer full name" id="cust-name" />
                </div>
                <div class="form-field">
                  <label>Phone Number</label>
                  <input formControlName="phone" placeholder="+94 77 123 4567" id="cust-phone" />
                </div>
                <div class="form-field">
                  <label>Email Address</label>
                  <input formControlName="email" type="email" placeholder="customer@email.com" id="cust-email" />
                </div>
                <div class="form-field full">
                  <label>Address</label>
                  <input formControlName="address" placeholder="Street, City" id="cust-address" />
                </div>
              </div>
              <div class="dialog-actions">
                <button type="button" class="btn-cancel" (click)="closeDialog()">Cancel</button>
                <button type="submit" class="btn-save" [disabled]="form.invalid || saving">
                  {{ saving ? 'Saving...' : (editCustomer ? 'Update' : 'Add Customer') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .customers { display: flex; flex-direction: column; gap: 20px; }
    .filters-bar { display: flex; gap: 16px; align-items: center; padding: 14px 20px; }
    .filter-search { display: flex; align-items: center; gap: 8px; flex: 1; background: rgba(255,255,255,0.04); border: 1px solid var(--border); border-radius: 8px; padding: 0 12px; }
    .filter-search mat-icon { color: var(--text-muted); }
    .filter-input { flex: 1; background: none; border: none; outline: none; color: var(--text-primary); font-size: 14px; padding: 10px 0; }
    .table-card { padding: 0; overflow: hidden; }
    .cust-cell { display: flex; align-items: center; gap: 12px; }
    .cust-avatar { width: 36px; height: 36px; background: linear-gradient(135deg, var(--primary), var(--secondary)); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; color: white; flex-shrink: 0; }
    .cust-name { display: block; font-size: 13px; font-weight: 600; color: var(--text-primary); }
    .cust-email { font-size: 11px; color: var(--text-muted); }
    .phone-txt, .addr-txt { font-size: 13px; color: var(--text-secondary); }
    .purchase-amt { font-size: 14px; font-weight: 700; color: var(--success); }
    .action-btns { display: flex; gap: 6px; }
    .action-btn { width: 32px; height: 32px; border: none; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: var(--transition); }
    .action-btn mat-icon { font-size: 16px; }
    .action-btn.edit { background: rgba(108,99,255,0.12); color: var(--primary-light); }
    .action-btn.edit:hover { background: rgba(108,99,255,0.25); }
    .action-btn.delete { background: rgba(255,82,82,0.12); color: var(--danger); }
    .action-btn.delete:hover { background: rgba(255,82,82,0.25); }
    .empty-table { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 40px; color: var(--text-muted); }
    .empty-table mat-icon { font-size: 48px; opacity: 0.3; }
    .dialog-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(6px); display: flex; align-items: center; justify-content: center; z-index: 1000; }
    .dialog-box { background: var(--bg-card); border: 1px solid var(--border); border-radius: 20px; width: 100%; max-width: 500px; box-shadow: 0 30px 60px rgba(0,0,0,0.5); overflow: hidden; }
    .dialog-header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--border); }
    .dialog-header h3 { font-size: 16px; font-weight: 700; color: var(--text-primary); }
    .close-btn { background: none; border: none; cursor: pointer; color: var(--text-muted); display: flex; padding: 4px; border-radius: 6px; transition: var(--transition); }
    .close-btn:hover { color: var(--text-primary); background: rgba(255,255,255,0.05); }
    .dialog-form { padding: 24px; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    .form-field { display: flex; flex-direction: column; gap: 6px; }
    .form-field.full { grid-column: 1 / -1; }
    .form-field label { font-size: 12px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
    .form-field input { background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; color: var(--text-primary); font-size: 13px; outline: none; transition: var(--transition); }
    .form-field input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(108,99,255,0.15); }
    .dialog-actions { display: flex; gap: 10px; justify-content: flex-end; padding: 16px 24px; border-top: 1px solid var(--border); background: rgba(0,0,0,0.1); }
    .btn-cancel { padding: 10px 20px; background: rgba(255,255,255,0.06); border: 1px solid var(--border); border-radius: 8px; color: var(--text-secondary); font-size: 13px; font-family: 'Inter', sans-serif; cursor: pointer; transition: var(--transition); }
    .btn-cancel:hover { background: rgba(255,255,255,0.1); }
    .btn-save { padding: 10px 24px; background: linear-gradient(135deg, var(--primary), var(--primary-dark)); border: none; border-radius: 8px; color: white; font-size: 13px; font-weight: 600; font-family: 'Inter', sans-serif; cursor: pointer; transition: var(--transition); }
    .btn-save:hover:not(:disabled) { transform: translateY(-1px); }
    .btn-save:disabled { opacity: 0.6; cursor: not-allowed; }
  `]
})
export class CustomersComponent implements OnInit {
  customers: any[] = [];
  displayedColumns = ['name', 'phone', 'address', 'purchases', 'actions'];
  searchQuery = '';
  showDialog = false;
  editCustomer: any = null;
  form!: FormGroup;
  saving = false;

  constructor(private customerService: CustomerService, private fb: FormBuilder, private snackBar: MatSnackBar) {}

  ngOnInit() { this.loadCustomers(); this.initForm(); }

  initForm(c?: any) {
    this.form = this.fb.group({
      name: [c?.name || '', Validators.required],
      phone: [c?.phone || ''],
      email: [c?.email || '', Validators.email],
      address: [c?.address || ''],
    });
  }

  loadCustomers() {
    this.customerService.getCustomers(this.searchQuery).subscribe(res => this.customers = res.data);
  }

  openDialog(customer?: any) {
    this.editCustomer = customer || null;
    this.initForm(customer);
    this.showDialog = true;
  }

  closeDialog() { this.showDialog = false; this.editCustomer = null; }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    const req = this.editCustomer
      ? this.customerService.updateCustomer(this.editCustomer.id, this.form.value)
      : this.customerService.createCustomer(this.form.value);

    req.subscribe({
      next: () => { this.saving = false; this.closeDialog(); this.loadCustomers(); this.snackBar.open('Customer saved!', 'OK', { duration: 2000 }); },
      error: () => { this.saving = false; this.snackBar.open('Error saving customer', 'OK', { duration: 2000 }); }
    });
  }

  deleteCustomer(c: any) {
    if (!confirm(`Delete customer "${c.name}"?`)) return;
    this.customerService.deleteCustomer(c.id).subscribe(() => { this.loadCustomers(); this.snackBar.open('Customer deleted', 'OK', { duration: 2000 }); });
  }
}
