import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { filter } from 'rxjs/operators';

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Welcome back! Here\'s what\'s happening today.' },
  '/pos': { title: 'Point of Sale', subtitle: 'Process customer transactions quickly and easily.' },
  '/sales': { title: 'Sales History', subtitle: 'View and manage all completed transactions.' },
  '/inventory': { title: 'Inventory', subtitle: 'Manage your products and stock levels.' },
  '/customers': { title: 'Customers', subtitle: 'Manage your customer database.' },
  '/reports': { title: 'Reports', subtitle: 'Analyze your business performance.' },
  '/settings': { title: 'Settings', subtitle: 'Configure your POS system.' },
};

@Component({
  selector: 'app-header',
  imports: [CommonModule, MatIconModule, MatButtonModule, MatMenuModule, MatBadgeModule],
  template: `
    <header class="header">
      <div class="header-left">
        <h1 class="page-title-header">{{ pageTitle }}</h1>
        <p class="page-subtitle-header">{{ pageSubtitle }}</p>
      </div>

      <div class="header-right">
        <!-- Current Time -->
        <div class="time-display">
          <mat-icon>schedule</mat-icon>
          <span>{{ currentTime }}</span>
        </div>

        <!-- User Menu -->
        <button class="user-menu-btn" [matMenuTriggerFor]="userMenu">
          <div class="avatar">{{ userInitial }}</div>
          <div class="user-info-header">
            <span class="user-name-h">{{ userName }}</span>
            <span class="user-role-h">{{ userRole }}</span>
          </div>
          <mat-icon>expand_more</mat-icon>
        </button>

        <mat-menu #userMenu="matMenu" class="user-menu-panel">
          <div class="menu-header">
            <strong>{{ userName }}</strong>
            <small>{{ userEmail }}</small>
          </div>
          <button mat-menu-item (click)="logout()">
            <mat-icon>logout</mat-icon>
            <span>Sign Out</span>
          </button>
        </mat-menu>
      </div>
    </header>
  `,
  styles: [`
    .header {
      height: var(--header-height);
      background: var(--bg-card);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 24px;
      flex-shrink: 0;
      backdrop-filter: blur(10px);
    }

    .page-title-header {
      font-size: 18px;
      font-weight: 700;
      color: var(--text-primary);
      letter-spacing: -0.3px;
    }

    .page-subtitle-header {
      font-size: 12px;
      color: var(--text-muted);
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .time-display {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--text-secondary);
      font-size: 13px;
      padding: 6px 12px;
      background: rgba(255,255,255,0.04);
      border-radius: 8px;
      border: 1px solid var(--border);
    }

    .time-display mat-icon { font-size: 16px; width: 16px; height: 16px; }

    .user-menu-btn {
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(255,255,255,0.04);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 6px 12px;
      cursor: pointer;
      transition: var(--transition);
      color: var(--text-primary);
    }

    .user-menu-btn:hover {
      background: rgba(108,99,255,0.1);
      border-color: rgba(108,99,255,0.3);
    }

    .avatar {
      width: 30px; height: 30px;
      background: linear-gradient(135deg, var(--primary), var(--secondary));
      border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 13px;
      font-weight: 700;
      color: white;
    }

    .user-info-header { text-align: left; }

    .user-name-h {
      display: block;
      font-size: 13px;
      font-weight: 600;
    }

    .user-role-h {
      display: block;
      font-size: 10px;
      color: var(--text-muted);
      text-transform: capitalize;
    }

    .user-menu-btn mat-icon { color: var(--text-muted); font-size: 18px; }

    .menu-header {
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 4px;
    }

    .menu-header strong { display: block; color: var(--text-primary); }
    .menu-header small { color: var(--text-muted); font-size: 11px; }
  `]
})
export class HeaderComponent implements OnInit {
  pageTitle = 'Dashboard';
  pageSubtitle = '';
  currentTime = '';

  constructor(private router: Router, private auth: AuthService) {}

  ngOnInit() {
    this.updateTitle(this.router.url);
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      this.updateTitle(e.urlAfterRedirects || e.url);
    });
    this.updateClock();
    setInterval(() => this.updateClock(), 1000);
  }

  updateTitle(url: string) {
    const path = '/' + url.split('/')[1];
    const meta = PAGE_TITLES[path] || { title: 'POS System', subtitle: '' };
    this.pageTitle = meta.title;
    this.pageSubtitle = meta.subtitle;
  }

  updateClock() {
    this.currentTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  get userName(): string { return this.auth.currentUser?.name || 'User'; }
  get userEmail(): string { return this.auth.currentUser?.email || ''; }
  get userRole(): string { return this.auth.currentUser?.role || 'cashier'; }
  get userInitial(): string { return this.userName.charAt(0).toUpperCase(); }
  logout() { this.auth.logout(); }
}
