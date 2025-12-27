import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FitnessDataService } from '../../services';
import { AuthService } from '../../services/auth.service';
import { calculateWorkoutCompletion, Exercise, DayWorkout } from '../../models';
import { ExerciseInfoDialogComponent } from './exercise-info-dialog.component';
import { ExerciseBrowserDialogComponent } from './exercise-browser-dialog.component';
import { ExerciseDBExercise } from '../../services/exercisedb.service';

@Component({
  selector: 'app-workouts',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatDialogModule,
    MatSnackBarModule
  ],
  templateUrl: './workouts.component.html',
  styleUrl: './workouts.component.css'
})
export class WorkoutsComponent {
  private dataService = inject(FitnessDataService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);
  authService = inject(AuthService);

  readonly weeklyWorkout = this.dataService.weeklyWorkout;
  readonly selectedDayIndex = signal(this.getTodayIndex());

  readonly selectedDay = computed(() => {
    return this.weeklyWorkout().days[this.selectedDayIndex()];
  });

  readonly weekProgress = computed(() => {
    const week = this.weeklyWorkout();
    const totalExercises = week.days.reduce((sum, day) => sum + day.exercises.length, 0);
    const completedExercises = week.days.reduce(
      (sum, day) => sum + day.exercises.filter(e => e.completed).length, 0
    );
    return totalExercises > 0 ? Math.round((completedExercises / totalExercises) * 100) : 0;
  });

  selectDay(index: number): void {
    this.selectedDayIndex.set(index);
  }

  toggleExercise(exerciseId: string): void {
    this.dataService.toggleExerciseComplete(this.selectedDayIndex(), exerciseId);
  }

  toggleExerciseForDay(dayIndex: number, exerciseId: string): void {
    this.dataService.toggleExerciseComplete(dayIndex, exerciseId);
  }

  getDayCompletion(day: DayWorkout): number {
    return calculateWorkoutCompletion(day);
  }

  showExerciseInfo(exercise: Exercise): void {
    this.dialog.open(ExerciseInfoDialogComponent, {
      data: exercise,
      width: '400px',
      panelClass: 'exercise-dialog'
    });
  }

  openExerciseBrowser(dayIndex?: number): void {
    const dialogRef = this.dialog.open(ExerciseBrowserDialogComponent, {
      width: '90vw',
      maxWidth: '1200px',
      height: '90vh',
      panelClass: 'exercise-browser-dialog'
    });

    dialogRef.afterClosed().subscribe((selectedExercise: ExerciseDBExercise | undefined) => {
      if (selectedExercise) {
        this.addExerciseToDay(selectedExercise, dayIndex);
      }
    });
  }

  private addExerciseToDay(exerciseDBData: ExerciseDBExercise, dayIndex?: number): void {
    const targetDayIndex = dayIndex !== undefined ? dayIndex : this.selectedDayIndex();
    const currentDay = this.weeklyWorkout().days[targetDayIndex];
    
    if (!currentDay) {
      this.snackBar.open('Unable to add exercise - no day selected', 'Close', {
        duration: 3000,
        horizontalPosition: 'center',
        verticalPosition: 'bottom'
      });
      return;
    }

    // Convert ExerciseDB exercise to our format
    const newExercise: Exercise = {
      id: `ex_${Date.now()}`,
      name: exerciseDBData.name,
      muscleGroup: exerciseDBData.targetMuscles[0] || 'general',
      sets: 3,
      reps: 12,
      completed: false,
      instructions: exerciseDBData.instructions,
      gifUrl: exerciseDBData.gifUrl,
      equipment: exerciseDBData.equipments[0] || 'bodyweight'
    };

    // Add to the specified day
    this.dataService.addExerciseToDay(targetDayIndex, newExercise);
    
    this.snackBar.open(`Added "${newExercise.name}" to ${currentDay.day}`, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }

  removeExercise(dayIndex: number, exerciseId: string): void {
    const day = this.weeklyWorkout().days[dayIndex];
    const exercise = day.exercises.find(e => e.id === exerciseId);
    
    if (!exercise) return;

    this.dataService.removeExerciseFromDay(dayIndex, exerciseId);
    
    this.snackBar.open(`Removed "${exercise.name}" from ${day.day}`, 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }

  formatDuration(exercise: Exercise): string {
    if (exercise.duration) {
      return `${exercise.duration} min`;
    }
    if (exercise.sets && exercise.reps) {
      return `${exercise.sets} × ${exercise.reps}`;
    }
    return '';
  }

  private getTodayIndex(): number {
    const today = new Date().getDay();
    // Convert Sunday (0) to index 6, Monday (1) to index 0, etc.
    return today === 0 ? 6 : today - 1;
  }

  getWeekDateRange(): string {
    const week = this.weeklyWorkout();
    const start = new Date(week.startDate);
    const end = new Date(week.endDate);
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}`;
  }
}
