import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatStepperModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="register-container">
      <mat-card class="register-card">
        <mat-card-header>
          <div class="header-content">
            <mat-icon class="logo-icon">fitness_center</mat-icon>
            <mat-card-title>Create Account</mat-card-title>
            <mat-card-subtitle>Start your fitness journey today</mat-card-subtitle>
          </div>
        </mat-card-header>

        <mat-card-content>
          @if (authService.error()) {
            <div class="error-message">
              <mat-icon>error</mat-icon>
              <span>{{ authService.error() }}</span>
            </div>
          }

          <mat-stepper linear #stepper>
            <!-- Step 1: Account Info -->
            <mat-step [stepControl]="accountForm">
              <ng-template matStepLabel>Account</ng-template>
              <form [formGroup]="accountForm">
                <mat-form-field appearance="outline" class="full-width">
                  <mat-label>Full Name</mat-label>
                  <input matInput formControlName="name" placeholder="John Doe">
                  <mat-icon matPrefix>person</mat-icon>
                  @if (accountForm.get('name')?.hasError('required') && accountForm.get('name')?.touched) {
                    <mat-error>Name is required</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline" class="full-width">
                  <mat-label>Email</mat-label>
                  <input matInput type="email" formControlName="email" placeholder="you@example.com">
                  <mat-icon matPrefix>email</mat-icon>
                  @if (accountForm.get('email')?.hasError('required') && accountForm.get('email')?.touched) {
                    <mat-error>Email is required</mat-error>
                  }
                  @if (accountForm.get('email')?.hasError('email') && accountForm.get('email')?.touched) {
                    <mat-error>Please enter a valid email</mat-error>
                  }
                </mat-form-field>

                <mat-form-field appearance="outline" class="full-width">
                  <mat-label>Password</mat-label>
                  <input matInput [type]="hidePassword ? 'password' : 'text'" formControlName="password">
                  <mat-icon matPrefix>lock</mat-icon>
                  <button mat-icon-button matSuffix type="button" (click)="hidePassword = !hidePassword">
                    <mat-icon>{{ hidePassword ? 'visibility_off' : 'visibility' }}</mat-icon>
                  </button>
                  @if (accountForm.get('password')?.hasError('required') && accountForm.get('password')?.touched) {
                    <mat-error>Password is required</mat-error>
                  }
                  @if (accountForm.get('password')?.hasError('minlength') && accountForm.get('password')?.touched) {
                    <mat-error>Password must be at least 6 characters</mat-error>
                  }
                </mat-form-field>

                <div class="step-actions">
                  <button mat-raised-button color="primary" matStepperNext [disabled]="accountForm.invalid">
                    Next
                    <mat-icon>arrow_forward</mat-icon>
                  </button>
                </div>
              </form>
            </mat-step>

            <!-- Step 2: Personal Info -->
            <mat-step [stepControl]="personalForm">
              <ng-template matStepLabel>Personal</ng-template>
              <form [formGroup]="personalForm">
                <div class="form-row">
                  <mat-form-field appearance="outline">
                    <mat-label>Age</mat-label>
                    <input matInput type="number" formControlName="age" placeholder="25">
                    <mat-icon matPrefix>cake</mat-icon>
                    @if (personalForm.get('age')?.hasError('required') && personalForm.get('age')?.touched) {
                      <mat-error>Age is required</mat-error>
                    }
                    @if (personalForm.get('age')?.hasError('min') && personalForm.get('age')?.touched) {
                      <mat-error>Must be at least 13</mat-error>
                    }
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Gender</mat-label>
                    <mat-select formControlName="gender">
                      <mat-option value="male">Male</mat-option>
                      <mat-option value="female">Female</mat-option>
                      <mat-option value="other">Other</mat-option>
                    </mat-select>
                    <mat-icon matPrefix>wc</mat-icon>
                  </mat-form-field>
                </div>

                <div class="form-row">
                  <mat-form-field appearance="outline">
                    <mat-label>Height (cm)</mat-label>
                    <input matInput type="number" formControlName="height" placeholder="175">
                    <mat-icon matPrefix>height</mat-icon>
                    @if (personalForm.get('height')?.hasError('required') && personalForm.get('height')?.touched) {
                      <mat-error>Height is required</mat-error>
                    }
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Weight (kg)</mat-label>
                    <input matInput type="number" formControlName="weight" placeholder="70">
                    <mat-icon matPrefix>monitor_weight</mat-icon>
                    @if (personalForm.get('weight')?.hasError('required') && personalForm.get('weight')?.touched) {
                      <mat-error>Weight is required</mat-error>
                    }
                  </mat-form-field>
                </div>

                <div class="step-actions">
                  <button mat-button matStepperPrevious>
                    <mat-icon>arrow_back</mat-icon>
                    Back
                  </button>
                  <button mat-raised-button color="primary" matStepperNext [disabled]="personalForm.invalid">
                    Next
                    <mat-icon>arrow_forward</mat-icon>
                  </button>
                </div>
              </form>
            </mat-step>

            <!-- Step 3: Fitness Goal -->
            <mat-step [stepControl]="goalForm">
              <ng-template matStepLabel>Goal</ng-template>
              <form [formGroup]="goalForm">
                <p class="goal-label">What's your fitness goal?</p>
                
                <div class="goal-options">
                  @for (goalOption of goalOptions; track goalOption.value) {
                    <div 
                      class="goal-card" 
                      [class.selected]="goalForm.get('goal')?.value === goalOption.value"
                      (click)="selectGoal(goalOption.value)">
                      <mat-icon>{{ goalOption.icon }}</mat-icon>
                      <span class="goal-title">{{ goalOption.label }}</span>
                      <span class="goal-desc">{{ goalOption.description }}</span>
                    </div>
                  }
                </div>

                <div class="step-actions">
                  <button mat-button matStepperPrevious>
                    <mat-icon>arrow_back</mat-icon>
                    Back
                  </button>
                  <button 
                    mat-raised-button 
                    color="primary" 
                    (click)="onSubmit()"
                    [disabled]="goalForm.invalid || authService.isLoading()">
                    @if (authService.isLoading()) {
                      <mat-spinner diameter="20"></mat-spinner>
                      <span>Creating account...</span>
                    } @else {
                      <ng-container>
                        <mat-icon>check</mat-icon>
                        <span>Create Account</span>
                      </ng-container>
                    }
                  </button>
                </div>
              </form>
            </mat-step>
          </mat-stepper>
        </mat-card-content>

        <mat-card-actions>
          <p class="login-link">
            Already have an account? 
            <a routerLink="/login">Sign in</a>
          </p>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .register-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 1rem;
    }

    .register-card {
      width: 100%;
      max-width: 520px;
      padding: 2rem;
    }

    .header-content {
      width: 100%;
      text-align: center;
      margin-bottom: 1.5rem;
    }

    .logo-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: #667eea;
      margin-bottom: 1rem;
    }

    mat-card-title {
      font-size: 1.75rem !important;
      margin-bottom: 0.5rem;
    }

    .full-width {
      width: 100%;
    }

    .form-row {
      display: flex;
      gap: 1rem;
    }

    .form-row mat-form-field {
      flex: 1;
    }

    mat-form-field {
      margin-bottom: 0.5rem;
    }

    .error-message {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1rem;
      background: #ffebee;
      border-radius: 8px;
      color: #c62828;
      margin-bottom: 1rem;
    }

    .step-actions {
      display: flex;
      justify-content: space-between;
      margin-top: 1.5rem;
      padding-top: 1rem;
    }

    .goal-label {
      font-size: 1.1rem;
      font-weight: 500;
      margin-bottom: 1rem;
      text-align: center;
    }

    .goal-options {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .goal-card {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem;
      border: 2px solid #e0e0e0;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .goal-card:hover {
      border-color: #667eea;
      background: #f5f5ff;
    }

    .goal-card.selected {
      border-color: #667eea;
      background: #ede7f6;
    }

    .goal-card mat-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
      color: #667eea;
    }

    .goal-title {
      font-weight: 600;
      font-size: 1rem;
    }

    .goal-desc {
      font-size: 0.85rem;
      color: #666;
      margin-left: auto;
    }

    mat-card-actions {
      text-align: center;
      padding-top: 1rem;
    }

    .login-link {
      margin: 0;
      color: #666;
    }

    .login-link a {
      color: #667eea;
      text-decoration: none;
      font-weight: 500;
    }

    .login-link a:hover {
      text-decoration: underline;
    }

    ::ng-deep .mat-step-header .mat-step-icon-selected {
      background-color: #667eea !important;
    }

    ::ng-deep .mat-step-header .mat-step-icon-state-done {
      background-color: #4caf50 !important;
    }
  `]
})
export class RegisterComponent {
  authService = inject(AuthService);
  private fb = inject(FormBuilder);

  hidePassword = true;

  goalOptions = [
    { value: 'weight-loss', label: 'Weight Loss', icon: 'trending_down', description: 'Burn fat & get lean' },
    { value: 'muscle-gain', label: 'Muscle Gain', icon: 'fitness_center', description: 'Build strength & mass' },
    { value: 'maintenance', label: 'Maintenance', icon: 'balance', description: 'Stay fit & healthy' }
  ];

  accountForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  personalForm: FormGroup = this.fb.group({
    age: ['', [Validators.required, Validators.min(13), Validators.max(120)]],
    gender: ['male', [Validators.required]],
    height: ['', [Validators.required, Validators.min(50), Validators.max(300)]],
    weight: ['', [Validators.required, Validators.min(20), Validators.max(500)]]
  });

  goalForm: FormGroup = this.fb.group({
    goal: ['', [Validators.required]]
  });

  selectGoal(goal: string): void {
    this.goalForm.patchValue({ goal });
  }

  async onSubmit(): Promise<void> {
    if (this.accountForm.invalid || this.personalForm.invalid || this.goalForm.invalid) {
      return;
    }

    this.authService.clearError();
    
    const registerData = {
      ...this.accountForm.value,
      ...this.personalForm.value,
      ...this.goalForm.value,
      age: Number(this.personalForm.value.age),
      height: Number(this.personalForm.value.height),
      weight: Number(this.personalForm.value.weight)
    };

    await this.authService.register(registerData);
  }
}
