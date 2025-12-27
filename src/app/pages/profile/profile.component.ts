import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDividerModule } from '@angular/material/divider';
import { FitnessDataService } from '../../services';
import { FitnessGoal, getGoalLabel, getGoalClass } from '../../models';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatDividerModule
  ],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent {
  private dataService = inject(FitnessDataService);
  private fb = inject(FormBuilder);
  private snackBar = inject(MatSnackBar);

  readonly userProfile = this.dataService.userProfile;
  readonly isEditing = signal(false);

  readonly goalOptions: { value: FitnessGoal; label: string }[] = [
    { value: 'weight-loss', label: 'Weight Loss' },
    { value: 'muscle-gain', label: 'Muscle Gain' },
    { value: 'maintenance', label: 'Maintenance' }
  ];

  profileForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    age: ['', [Validators.required, Validators.min(13), Validators.max(120)]],
    gender: ['', Validators.required],
    height: ['', [Validators.required, Validators.min(100), Validators.max(250)]],
    weight: ['', [Validators.required, Validators.min(30), Validators.max(300)]],
    goal: ['', Validators.required]
  });

  constructor() {
    this.resetForm();
  }

  getGoalLabel = getGoalLabel;
  getGoalClass = getGoalClass;

  getInitials(): string {
    const name = this.userProfile().name;
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  getBMICategory(): { label: string; color: string } {
    const bmi = this.userProfile().bmi;
    if (bmi < 18.5) return { label: 'Underweight', color: 'var(--info)' };
    if (bmi < 25) return { label: 'Normal', color: 'var(--success)' };
    if (bmi < 30) return { label: 'Overweight', color: 'var(--warning)' };
    return { label: 'Obese', color: 'var(--error)' };
  }

  startEditing(): void {
    this.isEditing.set(true);
    this.resetForm();
  }

  cancelEditing(): void {
    this.isEditing.set(false);
    this.resetForm();
  }

  saveProfile(): void {
    if (this.profileForm.valid) {
      this.dataService.updateUser(this.profileForm.value);
      this.isEditing.set(false);
      this.snackBar.open('Profile updated successfully!', 'Close', {
        duration: 3000,
        horizontalPosition: 'end',
        verticalPosition: 'top'
      });
    }
  }

  private resetForm(): void {
    const user = this.userProfile();
    this.profileForm.patchValue({
      name: user.name,
      email: user.email,
      age: user.age,
      gender: user.gender,
      height: user.height,
      weight: user.weight,
      goal: user.goal
    });
  }
}
