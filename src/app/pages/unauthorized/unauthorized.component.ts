import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <div class="unauthorized-container">
      <mat-card class="unauthorized-card">
        <div class="icon-wrapper">
          <mat-icon>lock</mat-icon>
        </div>
        
        <h1>Access Denied</h1>
        <p>You don't have permission to access this page.</p>
        <p class="sub-text">Please contact an administrator if you believe this is an error.</p>

        <div class="actions">
          <a mat-raised-button color="primary" routerLink="/profile">
            <mat-icon>home</mat-icon>
            Go to Dashboard
          </a>
          <a mat-stroked-button routerLink="/login">
            <mat-icon>login</mat-icon>
            Sign in with different account
          </a>
        </div>
      </mat-card>
    </div>
  `,
  styles: [`
    .unauthorized-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%);
      padding: 1rem;
    }

    .unauthorized-card {
      width: 100%;
      max-width: 450px;
      padding: 3rem 2rem;
      text-align: center;
    }

    .icon-wrapper {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: #ffebee;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 1.5rem;
    }

    .icon-wrapper mat-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: #c62828;
    }

    h1 {
      font-size: 1.75rem;
      margin: 0 0 0.5rem;
      color: #333;
    }

    p {
      color: #666;
      margin: 0 0 0.5rem;
    }

    .sub-text {
      font-size: 0.9rem;
      color: #999;
      margin-bottom: 2rem;
    }

    .actions {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .actions a {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }
  `]
})
export class UnauthorizedComponent {}
