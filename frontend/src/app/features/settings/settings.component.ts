import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SettingsService } from '../../core/services/data.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-settings',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="settings animate-fade-in">
      <div class="page-header">
        <div>
          <h2 class="page-title">Settings</h2>
          <p class="page-subtitle">Configure your POS system</p>
        </div>
      </div>

      <div class="settings-grid">

        <!-- Shop Info -->
        <div class="card settings-card">
          <div class="settings-card-header">
            <mat-icon>store</mat-icon>
            <h3>Shop Information</h3>
          </div>
          @if (shopSettings) {
            <div class="settings-fields">
              <div class="setting-field">
                <label>Shop Name</label>
                <input [(ngModel)]="shopSettings.shop_name" class="setting-input" id="set-shop-name" />
              </div>
              <div class="setting-field">
                <label>Phone Number</label>
                <input [(ngModel)]="shopSettings.shop_phone" class="setting-input" id="set-shop-phone" />
              </div>
              <div class="setting-field full">
                <label>Address</label>
                <input [(ngModel)]="shopSettings.shop_address" class="setting-input" id="set-shop-addr" />
              </div>
              <div class="setting-field">
                <label>Currency</label>
                <select [(ngModel)]="shopSettings.currency" class="setting-select" id="set-currency">
                  <option value="LKR">LKR (Sri Lankan Rupee)</option>
                  <option value="USD">USD (US Dollar)</option>
                  <option value="EUR">EUR (Euro)</option>
                </select>
              </div>
              <div class="setting-field">
                <label>Tax Rate (%)</label>
                <input [(ngModel)]="shopSettings.tax_rate" type="number" min="0" max="100" class="setting-input" id="set-tax" />
              </div>
              <div class="setting-field full">
                <label>Receipt Footer</label>
                <input [(ngModel)]="shopSettings.receipt_footer" class="setting-input" id="set-footer" />
              </div>
              <button class="save-btn" (click)="saveShopSettings()">
                <mat-icon>save</mat-icon> Save Settings
              </button>
            </div>
          }
        </div>

        <!-- User Management -->
        <div class="card settings-card">
          <div class="settings-card-header">
            <mat-icon>manage_accounts</mat-icon>
            <h3>User Management</h3>
          </div>

          <div class="users-list">
            @for (user of users; track user.id) {
              <div class="user-row">
                <div class="user-avatar-sm">{{ user.name.charAt(0).toUpperCase() }}</div>
                <div class="user-info-sm">
                  <span class="user-name-sm">{{ user.name }}</span>
                  <span class="user-email-sm">{{ user.email }}</span>
                </div>
                <span class="badge" [class]="user.role === 'admin' ? 'badge-primary' : 'badge-info'">{{ user.role }}</span>
                <span class="badge" [class]="user.is_active ? 'badge-success' : 'badge-danger'">{{ user.is_active ? 'Active' : 'Inactive' }}</span>
                @if (user.id !== currentUserId) {
                  <button class="toggle-btn" (click)="toggleUser(user)">
                    <mat-icon>{{ user.is_active ? 'block' : 'check_circle' }}</mat-icon>
                  </button>
                }
              </div>
            }
          </div>

          <!-- Add User Form -->
          <div class="add-user-section">
            <h4 class="add-user-title">Add New User</h4>
            <form [formGroup]="userForm" (ngSubmit)="addUser()" class="user-form">
              <div class="form-grid-2">
                <input formControlName="name" placeholder="Full Name" class="form-inp" id="new-user-name" />
                <input formControlName="email" type="email" placeholder="Email" class="form-inp" id="new-user-email" />
                <input formControlName="password" type="password" placeholder="Password" class="form-inp" id="new-user-pass" />
                <select formControlName="role" class="form-inp" id="new-user-role">
                  <option value="cashier">Cashier</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <button type="submit" class="add-user-btn" [disabled]="userForm.invalid || addingUser">
                <mat-icon>person_add</mat-icon>
                {{ addingUser ? 'Adding...' : 'Add User' }}
              </button>
            </form>
          </div>
        </div>
      </div>

      <!-- System Info -->
      <div class="card">
        <div class="settings-card-header" style="margin-bottom: 16px;">
          <mat-icon>info</mat-icon>
          <h3>System Information</h3>
        </div>
        <div class="sys-info-grid">
          <div class="sys-item"><span>Application</span><strong>SuperMart POS</strong></div>
          <div class="sys-item"><span>Version</span><strong>1.0.0</strong></div>
          <div class="sys-item"><span>Backend</span><strong>Node.js + Express</strong></div>
          <div class="sys-item"><span>Database</span><strong>SQLite</strong></div>
          <div class="sys-item"><span>Frontend</span><strong>Angular 22</strong></div>
          <div class="sys-item"><span>Logged in as</span><strong>{{ currentUserName }} ({{ currentUserRole }})</strong></div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .settings { display: flex; flex-direction: column; gap: 20px; }
    .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; }
    .settings-card-header { display: flex; align-items: center; gap: 10px; margin-bottom: 20px; }
    .settings-card-header mat-icon { color: var(--primary-light); }
    .settings-card-header h3 { font-size: 15px; font-weight: 700; color: var(--text-primary); }
    .settings-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .setting-field { display: flex; flex-direction: column; gap: 6px; }
    .setting-field.full { grid-column: 1 / -1; }
    .setting-field label { font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; }
    .setting-input, .setting-select { background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; color: var(--text-primary); font-size: 13px; outline: none; transition: var(--transition); font-family: 'Inter', sans-serif; }
    .setting-input:focus, .setting-select:focus { border-color: var(--primary); }
    .save-btn { grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; background: linear-gradient(135deg, var(--primary), var(--primary-dark)); border: none; border-radius: 10px; color: white; font-size: 14px; font-weight: 600; font-family: 'Inter', sans-serif; cursor: pointer; transition: var(--transition); box-shadow: 0 4px 15px rgba(108,99,255,0.3); margin-top: 4px; }
    .save-btn:hover { transform: translateY(-1px); }
    .users-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 20px; }
    .user-row { display: flex; align-items: center; gap: 10px; padding: 10px 12px; background: rgba(255,255,255,0.03); border-radius: 8px; border: 1px solid var(--border); }
    .user-avatar-sm { width: 32px; height: 32px; background: linear-gradient(135deg, var(--primary), var(--secondary)); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; color: white; flex-shrink: 0; }
    .user-info-sm { flex: 1; }
    .user-name-sm { display: block; font-size: 13px; font-weight: 600; color: var(--text-primary); }
    .user-email-sm { font-size: 11px; color: var(--text-muted); }
    .toggle-btn { width: 30px; height: 30px; background: none; border: none; cursor: pointer; color: var(--text-muted); display: flex; align-items: center; justify-content: center; border-radius: 6px; transition: var(--transition); }
    .toggle-btn:hover { background: rgba(255,255,255,0.06); color: var(--text-primary); }
    .toggle-btn mat-icon { font-size: 16px; }
    .add-user-section { border-top: 1px solid var(--border); padding-top: 16px; }
    .add-user-title { font-size: 13px; font-weight: 600; color: var(--text-secondary); margin-bottom: 12px; }
    .user-form { display: flex; flex-direction: column; gap: 12px; }
    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .form-inp { background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; color: var(--text-primary); font-size: 13px; outline: none; font-family: 'Inter', sans-serif; }
    .form-inp:focus { border-color: var(--primary); }
    .add-user-btn { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 16px; background: rgba(76,175,130,0.15); border: 1px solid rgba(76,175,130,0.3); border-radius: 8px; color: var(--success); font-size: 13px; font-weight: 600; font-family: 'Inter', sans-serif; cursor: pointer; transition: var(--transition); }
    .add-user-btn:hover:not(:disabled) { background: rgba(76,175,130,0.25); }
    .add-user-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .sys-info-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .sys-item { padding: 14px; background: rgba(255,255,255,0.03); border-radius: 8px; border: 1px solid var(--border); }
    .sys-item span { display: block; font-size: 11px; color: var(--text-muted); margin-bottom: 4px; }
    .sys-item strong { font-size: 14px; color: var(--text-primary); }
  `]
})
export class SettingsComponent implements OnInit {
  shopSettings: any = null;
  users: any[] = [];
  userForm!: FormGroup;
  addingUser = false;

  constructor(
    private settingsService: SettingsService,
    private auth: AuthService,
    private fb: FormBuilder,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit() {
    this.loadSettings();
    this.loadUsers();
    this.userForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      role: ['cashier'],
    });
  }

  loadSettings() {
    this.settingsService.getSettings().subscribe(res => this.shopSettings = res.data);
  }

  loadUsers() {
    this.settingsService.getUsers().subscribe(res => this.users = res.data);
  }

  saveShopSettings() {
    this.settingsService.updateSettings(this.shopSettings).subscribe({
      next: () => this.snackBar.open('Settings saved!', 'OK', { duration: 2000 }),
      error: () => this.snackBar.open('Error saving settings', 'OK', { duration: 2000 })
    });
  }

  addUser() {
    if (this.userForm.invalid) return;
    this.addingUser = true;
    this.settingsService.createUser(this.userForm.value).subscribe({
      next: () => {
        this.addingUser = false;
        this.userForm.reset({ role: 'cashier' });
        this.loadUsers();
        this.snackBar.open('User added!', 'OK', { duration: 2000 });
      },
      error: (err) => {
        this.addingUser = false;
        this.snackBar.open(err.error?.message || 'Error adding user', 'OK', { duration: 2500 });
      }
    });
  }

  toggleUser(user: any) {
    this.settingsService.toggleUser(user.id).subscribe(() => { this.loadUsers(); });
  }

  get currentUserId(): number { return this.auth.currentUser?.id || 0; }
  get currentUserName(): string { return this.auth.currentUser?.name || ''; }
  get currentUserRole(): string { return this.auth.currentUser?.role || ''; }
}
