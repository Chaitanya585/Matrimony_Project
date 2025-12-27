import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatIconModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="login-container">
      <div class="login-card">
        <div class="header">
          <mat-icon class="logo">fitness_center</mat-icon>
          <h1>Sign In</h1>
        </div>

        @if (authService.error()) {
          <div class="error">
            {{ authService.error() }}
          </div>
        }

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label for="email">Email</label>
            <input 
              id="email"
              type="email" 
              formControlName="email" 
              placeholder="name@example.com">
            @if (loginForm.get('email')?.hasError('required') && loginForm.get('email')?.touched) {
              <span class="error-text">Email is required</span>
            }
            @if (loginForm.get('email')?.hasError('email') && loginForm.get('email')?.touched) {
              <span class="error-text">Enter a valid email</span>
            }
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <div class="password-field">
              <input 
                id="password"
                [type]="hidePassword ? 'password' : 'text'" 
                formControlName="password">
              <button 
                type="button" 
                class="toggle-password"
                (click)="hidePassword = !hidePassword">
                <mat-icon>{{ hidePassword ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </div>
            @if (loginForm.get('password')?.hasError('required') && loginForm.get('password')?.touched) {
              <span class="error-text">Password is required</span>
            }
          </div>

          <button 
            type="submit" 
            class="submit-btn"
            [disabled]="loginForm.invalid || authService.isLoading()">
            @if (authService.isLoading()) {
              <mat-spinner diameter="16"></mat-spinner>
            } @else {
              Sign In
            }
          </button>
        </form>

        <div class="footer">
          <span>Don't have an account?</span>
          <a routerLink="/register">Create one</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fafafa;
      padding: 1.5rem;
    }

    .login-card {
      width: 100%;
      max-width: 380px;
      background: white;
      padding: 2.5rem;
      border-radius: 8px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    .header {
      text-align: center;
      margin-bottom: 2rem;
    }

    .logo {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: #2e7d32;
      margin-bottom: 0.5rem;
    }

    h1 {
      font-size: 1.5rem;
      font-weight: 600;
      color: #212121;
      margin: 0;
    }

    .error {
      padding: 0.75rem;
      background: #ffebee;
      border-left: 3px solid #d32f2f;
      border-radius: 4px;
      color: #c62828;
      font-size: 0.875rem;
      margin-bottom: 1.5rem;
    }

    .form-group {
      margin-bottom: 1.25rem;
    }

    label {
      display: block;
      font-size: 0.875rem;
      font-weight: 500;
      color: #424242;
      margin-bottom: 0.5rem;
    }

    input {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid #e0e0e0;
      border-radius: 4px;
      font-size: 0.9375rem;
      transition: border-color 0.2s;
      box-sizing: border-box;
    }

    input:focus {
      outline: none;
      border-color: #2e7d32;
    }

    input::placeholder {
      color: #9e9e9e;
    }

    .password-field {
      position: relative;
      display: flex;
      align-items: center;
    }

    .toggle-password {
      position: absolute;
      right: 0.5rem;
      background: none;
      border: none;
      padding: 0.25rem;
      cursor: pointer;
      color: #757575;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .toggle-password mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .error-text {
      display: block;
      font-size: 0.75rem;
      color: #d32f2f;
      margin-top: 0.25rem;
    }

    .submit-btn {
      width: 100%;
      padding: 0.875rem;
      background: #2e7d32;
      color: white;
      border: none;
      border-radius: 4px;
      font-size: 0.9375rem;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.2s;
      margin-top: 0.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }

    .submit-btn:hover:not(:disabled) {
      background: #1b5e20;
    }

    .submit-btn:disabled {
      background: #a5d6a7;
      cursor: not-allowed;
    }

    .submit-btn mat-spinner {
      display: inline-block;
    }

    .footer {
      text-align: center;
      margin-top: 1.5rem;
      font-size: 0.875rem;
      color: #757575;
    }

    .footer a {
      color: #2e7d32;
      text-decoration: none;
      font-weight: 500;
      margin-left: 0.25rem;
    }

    .footer a:hover {
      text-decoration: underline;
    }

    @media (max-width: 600px) {
      .login-card {
        padding: 2rem 1.5rem;
      }
    }
  `]
})
export class LoginComponent {
  authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);

  hidePassword = true;

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  async onSubmit(): Promise<void> {
    if (this.loginForm.invalid) return;

    this.authService.clearError();
    await this.authService.login(this.loginForm.value);
  }
}
