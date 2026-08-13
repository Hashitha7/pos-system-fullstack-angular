import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [
    CommonModule, ReactiveFormsModule,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule
  ],
  template: `
    <div class="login-page">
      <div class="login-bg">
        <div class="bg-orb orb1"></div>
        <div class="bg-orb orb2"></div>
        <div class="bg-orb orb3"></div>
      </div>

      <div class="login-card animate-fade-in">
        <!-- Logo -->
        <div class="brand">
          <div class="brand-icon">
            <span class="material-icons">point_of_sale</span>
          </div>
          <h1 class="brand-name">SuperMart POS</h1>
          <p class="brand-tagline">Point of Sale Management System</p>
        </div>

        <!-- Form -->
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form">
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <div class="input-wrap">
              <span class="material-icons input-icon">email</span>
              <input
                type="email"
                formControlName="email"
                class="form-input"
                placeholder="admin@pos.com"
                id="login-email"
              />
            </div>
            @if (form.get('email')?.invalid && form.get('email')?.touched) {
              <span class="error-msg">Valid email required</span>
            }
          </div>

          <div class="form-group">
            <label class="form-label">Password</label>
            <div class="input-wrap">
              <span class="material-icons input-icon">lock</span>
              <input
                [type]="showPass ? 'text' : 'password'"
                formControlName="password"
                class="form-input"
                placeholder="••••••••"
                id="login-password"
              />
              <button type="button" class="toggle-pass" (click)="showPass = !showPass">
                <span class="material-icons">{{ showPass ? 'visibility_off' : 'visibility' }}</span>
              </button>
            </div>
            @if (form.get('password')?.invalid && form.get('password')?.touched) {
              <span class="error-msg">Password required</span>
            }
          </div>

          @if (errorMsg) {
            <div class="alert-error">
              <span class="material-icons">error_outline</span>
              {{ errorMsg }}
            </div>
          }

          <button type="submit" class="submit-btn" [disabled]="loading" id="login-submit">
            @if (loading) {
              <mat-spinner diameter="20" />
            } @else {
              <span class="material-icons">login</span>
            }
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <!-- Hints -->
        <div class="login-hints">
          <div class="hint">
            <span class="hint-role">Admin</span>
            <span class="hint-cred">admin&#64;pos.com / admin123</span>
          </div>
          <div class="hint">
            <span class="hint-role">Cashier</span>
            <span class="hint-cred">cashier&#64;pos.com / cashier123</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @import url('https://fonts.googleapis.com/icon?family=Material+Icons');

    .login-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--bg-dark);
      position: relative;
      overflow: hidden;
    }

    .login-bg { position: absolute; inset: 0; pointer-events: none; }

    .bg-orb {
      position: absolute;
      border-radius: 50%;
      filter: blur(80px);
      opacity: 0.4;
    }

    .orb1 { width: 400px; height: 400px; background: var(--primary); top: -100px; left: -100px; animation: float 8s ease-in-out infinite; }
    .orb2 { width: 300px; height: 300px; background: var(--secondary); bottom: -80px; right: 10%; animation: float 10s ease-in-out infinite reverse; }
    .orb3 { width: 250px; height: 250px; background: var(--accent); top: 40%; left: 60%; animation: float 12s ease-in-out infinite; }

    @keyframes float {
      0%, 100% { transform: translateY(0) scale(1); }
      50% { transform: translateY(-30px) scale(1.05); }
    }

    .login-card {
      background: rgba(26, 26, 46, 0.85);
      backdrop-filter: blur(30px);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 24px;
      padding: 40px;
      width: 100%;
      max-width: 420px;
      box-shadow: 0 25px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(108,99,255,0.1);
      position: relative;
      z-index: 1;
    }

    .brand { text-align: center; margin-bottom: 36px; }

    .brand-icon {
      width: 64px; height: 64px;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      border-radius: 18px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 16px;
      box-shadow: 0 8px 24px rgba(108,99,255,0.4);
    }

    .brand-icon span { font-size: 32px; color: white; }

    .brand-name {
      font-size: 26px;
      font-weight: 800;
      background: linear-gradient(135deg, #fff, var(--primary-light));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      letter-spacing: -0.5px;
    }

    .brand-tagline { color: var(--text-muted); font-size: 13px; margin-top: 4px; }

    .form { display: flex; flex-direction: column; gap: 20px; }

    .form-group { display: flex; flex-direction: column; gap: 8px; }

    .form-label {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-secondary);
      letter-spacing: 0.3px;
    }

    .input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .input-icon {
      position: absolute;
      left: 14px;
      color: var(--text-muted);
      font-size: 18px;
      pointer-events: none;
    }

    .form-input {
      width: 100%;
      padding: 13px 48px 13px 44px;
      background: rgba(255,255,255,0.06);
      border: 1px solid var(--border);
      border-radius: 10px;
      color: var(--text-primary);
      font-size: 14px;
      font-family: 'Inter', sans-serif;
      transition: var(--transition);
      outline: none;
    }

    .form-input:focus {
      border-color: var(--primary);
      background: rgba(108,99,255,0.08);
      box-shadow: 0 0 0 3px rgba(108,99,255,0.15);
    }

    .form-input::placeholder { color: var(--text-muted); }

    .toggle-pass {
      position: absolute;
      right: 12px;
      background: none;
      border: none;
      cursor: pointer;
      color: var(--text-muted);
      display: flex;
      padding: 4px;
      transition: var(--transition);
    }

    .toggle-pass:hover { color: var(--text-primary); }
    .toggle-pass span { font-size: 18px; }

    .error-msg { color: var(--danger); font-size: 12px; }

    .alert-error {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      background: rgba(255,82,82,0.1);
      border: 1px solid rgba(255,82,82,0.25);
      border-radius: 10px;
      color: var(--danger);
      font-size: 13px;
    }

    .alert-error span { font-size: 18px; }

    .submit-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      padding: 14px;
      background: linear-gradient(135deg, var(--primary), var(--primary-dark));
      border: none;
      border-radius: 12px;
      color: white;
      font-size: 15px;
      font-weight: 600;
      font-family: 'Inter', sans-serif;
      cursor: pointer;
      transition: var(--transition);
      box-shadow: 0 6px 20px rgba(108,99,255,0.35);
      margin-top: 4px;
    }

    .submit-btn:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 10px 28px rgba(108,99,255,0.5);
    }

    .submit-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }
    .submit-btn span { font-size: 20px; }

    .login-hints {
      margin-top: 28px;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .hint {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      background: rgba(255,255,255,0.03);
      border-radius: 8px;
      border: 1px solid var(--border);
    }

    .hint-role {
      font-size: 11px;
      font-weight: 600;
      color: var(--primary-light);
      text-transform: uppercase;
      letter-spacing: 0.6px;
    }

    .hint-cred {
      font-size: 11px;
      color: var(--text-muted);
      font-family: monospace;
    }
  `]
})
export class LoginComponent {
  form: FormGroup;
  loading = false;
  showPass = false;
  errorMsg = '';

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.form = this.fb.group({
      email: ['admin@pos.com', [Validators.required, Validators.email]],
      password: ['admin123', Validators.required]
    });
  }

  onSubmit() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.errorMsg = '';

    this.auth.login(this.form.value.email, this.form.value.password).subscribe({
      next: () => { this.loading = false; this.router.navigate(['/dashboard']); },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err.error?.message || 'Login failed. Please try again.';
      }
    });
  }
}
