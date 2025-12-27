import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatSelectModule } from '@angular/material/select';
import { ExerciseDBService, ExerciseDBExercise } from '../../services/exercisedb.service';

@Component({
  selector: 'app-exercise-browser-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatSelectModule
  ],
  template: `
    <div class="dialog-header">
      <h2>Browse Exercises</h2>
      <button mat-icon-button (click)="close()">
        <mat-icon>close</mat-icon>
      </button>
    </div>

    <div class="dialog-content">
      <!-- Search Bar -->
      <div class="search-bar">
        <mat-form-field appearance="outline" class="search-field">
          <mat-icon matPrefix>search</mat-icon>
          <input 
            matInput 
            [(ngModel)]="searchQuery"
            (ngModelChange)="onSearchChange()"
            placeholder="Search exercises...">
          @if (searchQuery) {
            <button mat-icon-button matSuffix (click)="clearSearch()">
              <mat-icon>close</mat-icon>
            </button>
          }
        </mat-form-field>
      </div>

      <!-- Filters -->
      <div class="filters">
        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Muscle Group</mat-label>
          <mat-select [(ngModel)]="selectedMuscle" (ngModelChange)="applyFilters()">
            <mat-option value="">All Muscles</mat-option>
            @for (muscle of muscles(); track muscle) {
              <mat-option [value]="muscle">{{ muscle | titlecase }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Equipment</mat-label>
          <mat-select [(ngModel)]="selectedEquipment" (ngModelChange)="applyFilters()">
            <mat-option value="">All Equipment</mat-option>
            @for (equip of equipment(); track equip) {
              <mat-option [value]="equip">{{ equip | titlecase }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Body Part</mat-label>
          <mat-select [(ngModel)]="selectedBodyPart" (ngModelChange)="applyFilters()">
            <mat-option value="">All Body Parts</mat-option>
            @for (part of bodyParts(); track part) {
              <mat-option [value]="part">{{ part | titlecase }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>

      <!-- Loading State -->
      @if (loading()) {
        <div class="loading-state">
          <mat-spinner diameter="40"></mat-spinner>
          <p>Loading exercises...</p>
        </div>
      }

      <!-- Error State -->
      @if (error()) {
        <div class="error-state">
          <mat-icon>error_outline</mat-icon>
          <p>{{ error() }}</p>
          <button mat-button color="primary" (click)="retrySearch()">Try Again</button>
        </div>
      }

      <!-- Results -->
      @if (!loading() && !error() && exercises().length > 0) {
        <div class="exercises-grid">
          @for (exercise of exercises(); track exercise.exerciseId) {
            <div class="exercise-card" (click)="selectExercise(exercise)">
              <img [src]="exercise.gifUrl" [alt]="exercise.name" class="exercise-gif">
              <div class="exercise-info">
                <h3>{{ exercise.name }}</h3>
                <div class="exercise-tags">
                  @for (muscle of exercise.targetMuscles; track muscle) {
                    <span class="tag muscle-tag">{{ muscle }}</span>
                  }
                  @for (equip of exercise.equipments; track equip) {
                    <span class="tag equipment-tag">{{ equip }}</span>
                  }
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Pagination -->
        <div class="pagination">
          <button 
            mat-button 
            [disabled]="currentPage() === 1"
            (click)="previousPage()">
            <mat-icon>chevron_left</mat-icon>
            Previous
          </button>
          <span class="page-info">Page {{ currentPage() }} of {{ totalPages() }}</span>
          <button 
            mat-button 
            [disabled]="currentPage() >= totalPages()"
            (click)="nextPage()">
            Next
            <mat-icon>chevron_right</mat-icon>
          </button>
        </div>
      }

      <!-- Empty State -->
      @if (!loading() && !error() && exercises().length === 0 && searchQuery) {
        <div class="empty-state">
          <mat-icon>search_off</mat-icon>
          <p>No exercises found for "{{ searchQuery }}"</p>
          <button mat-button color="primary" (click)="clearSearch()">Clear Search</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      border-bottom: 1px solid var(--divider);
    }

    .dialog-header h2 {
      margin: 0;
      font-size: 1.5rem;
      font-weight: 600;
    }

    .dialog-content {
      padding: 1.5rem;
      max-height: 70vh;
      overflow-y: auto;
    }

    .search-bar {
      margin-bottom: 1.5rem;
    }

    .search-field {
      width: 100%;
    }

    .filters {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .filter-field {
      width: 100%;
    }

    .loading-state,
    .error-state,
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 3rem 1rem;
      text-align: center;
    }

    .loading-state p,
    .error-state p,
    .empty-state p {
      margin: 1rem 0;
      color: var(--text-secondary);
    }

    .error-state mat-icon,
    .empty-state mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: var(--text-secondary);
      opacity: 0.5;
    }

    .exercises-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .exercise-card {
      border: 1px solid var(--divider);
      border-radius: 8px;
      overflow: hidden;
      cursor: pointer;
      transition: all 0.2s;
      background: var(--card-background);
    }

    .exercise-card:hover {
      border-color: var(--primary);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      transform: translateY(-2px);
    }

    .exercise-gif {
      width: 100%;
      height: 200px;
      object-fit: cover;
      background: #f5f5f5;
    }

    .exercise-info {
      padding: 1rem;
    }

    .exercise-info h3 {
      margin: 0 0 0.75rem 0;
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .exercise-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .tag {
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 500;
      text-transform: capitalize;
    }

    .muscle-tag {
      background: rgba(46, 125, 50, 0.1);
      color: var(--primary);
    }

    .equipment-tag {
      background: rgba(33, 150, 243, 0.1);
      color: #1976d2;
    }

    .pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 0;
      border-top: 1px solid var(--divider);
    }

    .page-info {
      font-size: 0.875rem;
      color: var(--text-secondary);
    }

    @media (max-width: 768px) {
      .exercises-grid {
        grid-template-columns: 1fr;
      }

      .filters {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class ExerciseBrowserDialogComponent {
  private dialogRef = inject(MatDialogRef<ExerciseBrowserDialogComponent>);
  private exerciseDBService = inject(ExerciseDBService);

  searchQuery = '';
  selectedMuscle = '';
  selectedEquipment = '';
  selectedBodyPart = '';

  loading = signal(false);
  error = signal<string | null>(null);
  exercises = signal<ExerciseDBExercise[]>([]);
  currentPage = signal(1);
  totalPages = signal(1);
  
  muscles = signal<string[]>([]);
  equipment = signal<string[]>([]);
  bodyParts = signal<string[]>([]);

  private readonly itemsPerPage = 12;
  private searchTimeout?: number;

  constructor() {
    this.loadFilterOptions();
    this.searchExercises();
  }

  private loadFilterOptions(): void {
    this.exerciseDBService.getAllMuscles().subscribe({
      next: (data) => this.muscles.set(data),
      error: (err) => console.error('Error loading muscles:', err)
    });

    this.exerciseDBService.getAllEquipment().subscribe({
      next: (data) => this.equipment.set(data),
      error: (err) => console.error('Error loading equipment:', err)
    });

    this.exerciseDBService.getAllBodyParts().subscribe({
      next: (data) => this.bodyParts.set(data),
      error: (err) => console.error('Error loading body parts:', err)
    });
  }

  onSearchChange(): void {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
    this.searchTimeout = window.setTimeout(() => {
      this.currentPage.set(1);
      this.searchExercises();
    }, 500);
  }

  applyFilters(): void {
    this.currentPage.set(1);
    this.searchExercises();
  }

  private searchExercises(): void {
    this.loading.set(true);
    this.error.set(null);

    const offset = (this.currentPage() - 1) * this.itemsPerPage;
    const hasFilters = this.selectedMuscle || this.selectedEquipment || this.selectedBodyPart;

    const searchObservable = hasFilters
      ? this.exerciseDBService.filterExercises({
          offset,
          limit: this.itemsPerPage,
          search: this.searchQuery || undefined,
          muscles: this.selectedMuscle ? [this.selectedMuscle] : undefined,
          equipment: this.selectedEquipment ? [this.selectedEquipment] : undefined,
          bodyParts: this.selectedBodyPart ? [this.selectedBodyPart] : undefined
        })
      : this.searchQuery
      ? this.exerciseDBService.searchExercises(this.searchQuery, offset, this.itemsPerPage)
      : this.exerciseDBService.getAllExercises(offset, this.itemsPerPage);

    searchObservable.subscribe({
      next: (response) => {
        this.exercises.set(Array.isArray(response.data) ? response.data : [response.data]);
        if (response.metadata) {
          this.totalPages.set(response.metadata.totalPages);
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Search error:', err);
        this.error.set('Failed to load exercises. Please try again.');
        this.loading.set(false);
      }
    });
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.currentPage.set(1);
    this.searchExercises();
  }

  retrySearch(): void {
    this.searchExercises();
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(p => p + 1);
      this.searchExercises();
    }
  }

  previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update(p => p - 1);
      this.searchExercises();
    }
  }

  selectExercise(exercise: ExerciseDBExercise): void {
    this.dialogRef.close(exercise);
  }

  close(): void {
    this.dialogRef.close();
  }
}
