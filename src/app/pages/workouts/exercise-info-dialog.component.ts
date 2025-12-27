import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Exercise } from '../../models';

@Component({
  selector: 'app-exercise-info-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="exercise-dialog-content">
      <div class="dialog-header">
        @if (data.gifUrl) {
          <img [src]="data.gifUrl" [alt]="data.name" class="exercise-gif">
        } @else {
          <div class="exercise-icon">
            <mat-icon>fitness_center</mat-icon>
          </div>
        }
        <div class="header-text">
          <h2>{{ data.name }}</h2>
          @if (data.equipment) {
            <span class="equipment-badge">{{ data.equipment }}</span>
          }
        </div>
      </div>
      
      <div class="exercise-details">
        <div class="detail-item">
          <mat-icon>category</mat-icon>
          <span class="detail-label">Muscle Group</span>
          <span class="detail-value">{{ data.muscleGroup }}</span>
        </div>
        
        @if (data.sets && data.reps) {
          <div class="detail-item">
            <mat-icon>repeat</mat-icon>
            <span class="detail-label">Sets × Reps</span>
            <span class="detail-value">{{ data.sets }} × {{ data.reps }}</span>
          </div>
        }
        
        @if (data.duration) {
          <div class="detail-item">
            <mat-icon>timer</mat-icon>
            <span class="detail-label">Duration</span>
            <span class="detail-value">{{ data.duration }} minutes</span>
          </div>
        }
      </div>
      
      <div class="instructions-section">
        <h3>
          <mat-icon>info</mat-icon>
          Instructions
        </h3>
        @if (Array.isArray(data.instructions)) {
          <ol>
            @for (instruction of data.instructions; track instruction) {
              <li>{{ instruction }}</li>
            }
          </ol>
        } @else {
          <p>{{ data.instructions }}</p>
        }
      </div>
      
      <div class="dialog-actions">
        <button mat-raised-button color="primary" (click)="close()">Got it!</button>
      </div>
    </div>
  `,
  styles: [`
    .exercise-dialog-content {
      padding: 8px;
    }
    
    .dialog-header {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
    }
    
    .exercise-gif {
      width: 80px;
      height: 80px;
      object-fit: cover;
      border-radius: 12px;
      background: #f5f5f5;
    }
    
    .exercise-icon {
      width: 56px;
      height: 56px;
      border-radius: 16px;
      background: linear-gradient(135deg, var(--primary), var(--secondary));
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    
    .exercise-icon mat-icon {
      color: white;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .header-text {
      flex: 1;
    }
    
    .dialog-header h2 {
      margin: 0 0 4px 0;
      font-size: 22px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .equipment-badge {
      display: inline-block;
      padding: 4px 8px;
      background: rgba(33, 150, 243, 0.1);
      color: #1976d2;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 500;
      text-transform: capitalize;
    }
    
    .exercise-details {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 24px;
    }
    
    .detail-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: var(--background);
      border-radius: 10px;
    }
    
    .detail-item mat-icon {
      color: var(--primary);
    }
    
    .detail-label {
      color: var(--text-secondary);
      font-size: 13px;
      flex: 1;
    }
    
    .detail-value {
      font-weight: 600;
      color: var(--text-primary);
    }
    
    .instructions-section {
      background: var(--background);
      padding: 16px;
      border-radius: 12px;
      margin-bottom: 24px;
    }
    
    .instructions-section h3 {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 12px 0;
      font-size: 14px;
      font-weight: 600;
      color: var(--text-primary);
    }
    
    .instructions-section h3 mat-icon {
      color: var(--primary);
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    
    .instructions-section p {
      margin: 0;
      color: var(--text-secondary);
      line-height: 1.6;
    }

    .instructions-section ol {
      margin: 0;
      padding-left: 20px;
      color: var(--text-secondary);
      line-height: 1.6;
    }

    .instructions-section li {
      margin-bottom: 8px;
    }

    .instructions-section li:last-child {
      margin-bottom: 0;
    }
    
    .dialog-actions {
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class ExerciseInfoDialogComponent {
  data = inject<Exercise>(MAT_DIALOG_DATA);
  private dialogRef = inject(MatDialogRef<ExerciseInfoDialogComponent>);
  
  // Make Array available to template
  Array = Array;

  close(): void {
    this.dialogRef.close();
  }
}
