import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';

interface NavItem {
  path: string;
  icon: string;
  label: string;
  adminOnly?: boolean;
  badge?: string;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, MatIconModule, CommonModule],
  template: `
    <aside class="sidebar">
      <!-- Logo -->
      <div class="logo">
        <div class="logo-icon">
          <mat-icon>point_of_sale</mat-icon>
        </div>
        <div class="logo-text">
          <span class="logo-title">SuperMart</span>
          <span class="logo-sub">POS System</span>
        </div>
      </div>

      <!-- Nav -->
      <nav class="nav">
        <div class="nav-section">
          <span class="nav-label">MAIN</span>
          @for (item of mainNav; track item.path) {
            @if (!item.adminOnly || isAdmin) {
              <a class="nav-item" [routerLink]="item.path" routerLinkActive="active">
                <mat-icon>{{ item.icon }}</mat-icon>
                <span>{{ item.label }}</span>
                @if (item.badge) {
                  <span class="nav-badge">{{ item.badge }}</span>
                }
              </a>
            }
          }
        </div>

        <div class="nav-section">
          <span class="nav-label">MANAGEMENT</span>
          @for (item of mgmtNav; track item.path) {
            @if (!item.adminOnly || isAdmin) {
              <a class="nav-item" [routerLink]="item.path" routerLinkActive="active">
                <mat-icon>{{ item.icon }}</mat-icon>
                <span>{{ item.label }}</span>
              </a>
            }
          }
        </div>
      </nav>

      <!-- User Info -->
      <div class="user-section">
        <div class="user-avatar">{{ userInitial }}</div>
        <div class="user-info">
          <span class="user-name">{{ userName }}</span>
          <span class="user-role">{{ userRole }}</span>
        </div>
        <button class="logout-btn" (click)="logout()" title="Logout">
          <mat-icon>logout</mat-icon>
        </button>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: var(--sidebar-width);
      background: var(--bg-sidebar);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      height: 100vh;
      position: relative;
      overflow: hidden;
    }

    .sidebar::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 200px;
      background: radial-gradient(ellipse at top left, rgba(108,99,255,0.12) 0%, transparent 70%);
      pointer-events: none;
    }

    /* Logo */
    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 24px 20px;
      border-bottom: 1px solid var(--border);
    }

    .logo-icon {
      width: 40px; height: 40px;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      border-radius: 10px;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 15px rgba(108,99,255,0.35);
    }

    .logo-icon mat-icon { color: white; font-size: 22px; }

    .logo-title {
      display: block;
      font-size: 16px;
      font-weight: 700;
      color: var(--text-primary);
      letter-spacing: -0.3px;
    }

    .logo-sub {
      display: block;
      font-size: 10px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.8px;
    }

    /* Nav */
    .nav {
      flex: 1;
      overflow-y: auto;
      padding: 16px 12px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .nav-section { display: flex; flex-direction: column; gap: 2px; }

    .nav-label {
      font-size: 10px;
      font-weight: 600;
      color: var(--text-muted);
      letter-spacing: 1.2px;
      padding: 0 8px;
      margin-bottom: 6px;
      display: block;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      color: var(--text-secondary);
      text-decoration: none;
      font-size: 14px;
      font-weight: 500;
      transition: var(--transition);
      cursor: pointer;
      position: relative;
    }

    .nav-item mat-icon { font-size: 20px; width: 20px; height: 20px; flex-shrink: 0; }

    .nav-item:hover {
      background: rgba(108, 99, 255, 0.1);
      color: var(--text-primary);
    }

    .nav-item.active {
      background: linear-gradient(135deg, rgba(108,99,255,0.2), rgba(108,99,255,0.08));
      color: var(--primary-light);
      border-left: 3px solid var(--primary);
    }

    .nav-item.active mat-icon { color: var(--primary-light); }

    .nav-badge {
      margin-left: auto;
      background: var(--danger);
      color: white;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 10px;
    }

    /* User section */
    .user-section {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 16px;
      border-top: 1px solid var(--border);
      background: rgba(0,0,0,0.2);
    }

    .user-avatar {
      width: 36px; height: 36px;
      background: linear-gradient(135deg, var(--primary), var(--secondary));
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 14px;
      font-weight: 700;
      color: white;
      flex-shrink: 0;
    }

    .user-info { flex: 1; overflow: hidden; }

    .user-name {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .user-role {
      display: block;
      font-size: 10px;
      color: var(--text-muted);
      text-transform: capitalize;
    }

    .logout-btn {
      background: none;
      border: none;
      cursor: pointer;
      color: var(--text-muted);
      padding: 6px;
      border-radius: 6px;
      display: flex;
      transition: var(--transition);
    }

    .logout-btn:hover {
      color: var(--danger);
      background: rgba(255,82,82,0.1);
    }
  `]
})
export class SidebarComponent {
  mainNav: NavItem[] = [
    { path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { path: '/pos', icon: 'point_of_sale', label: 'Point of Sale' },
    { path: '/sales', icon: 'receipt_long', label: 'Sales History' },
  ];

  mgmtNav: NavItem[] = [
    { path: '/inventory', icon: 'inventory_2', label: 'Inventory', adminOnly: true },
    { path: '/customers', icon: 'people', label: 'Customers' },
    { path: '/reports', icon: 'bar_chart', label: 'Reports', adminOnly: true },
    { path: '/settings', icon: 'settings', label: 'Settings', adminOnly: true },
  ];

  constructor(private auth: AuthService) {}

  get isAdmin(): boolean { return this.auth.isAdmin; }
  get userName(): string { return this.auth.currentUser?.name || 'User'; }
  get userRole(): string { return this.auth.currentUser?.role || 'cashier'; }
  get userInitial(): string { return this.userName.charAt(0).toUpperCase(); }

  logout(): void { this.auth.logout(); }
}
