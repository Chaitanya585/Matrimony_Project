import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { FitnessDataService } from '../../services';
import { getCalorieProgress, getMealTypeIcon, getMealTypeLabel, Meal } from '../../models';

@Component({
  selector: 'app-meals',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatSlideToggleModule,
    MatChipsModule
  ],
  templateUrl: './meals.component.html',
  styleUrl: './meals.component.css'
})
export class MealsComponent {
  private dataService = inject(FitnessDataService);

  readonly dailyMealPlan = this.dataService.dailyMealPlan;
  readonly userProfile = this.dataService.userProfile;

  readonly calorieProgress = computed(() => {
    const plan = this.dailyMealPlan();
    return getCalorieProgress(plan.consumedCalories, plan.targetCalories);
  });

  readonly totalPlannedCalories = computed(() => {
    return this.dailyMealPlan().meals.reduce((sum, m) => sum + m.totalCalories, 0);
  });

  readonly mealsConsumed = computed(() => {
    return this.dailyMealPlan().meals.filter(m => m.consumed).length;
  });

  toggleMealConsumed(mealId: string): void {
    this.dataService.toggleMealConsumed(mealId);
  }

  getMealTypeIcon = getMealTypeIcon;
  getMealTypeLabel = getMealTypeLabel;

  getProgressBarClass(): string {
    const status = this.calorieProgress().status;
    return `progress-${status}`;
  }

  getFormattedDate(): string {
    const date = new Date();
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric' 
    };
    return date.toLocaleDateString('en-US', options);
  }

  getMealsByType(type: Meal['type']): Meal[] {
    return this.dailyMealPlan().meals.filter(m => m.type === type);
  }

  getTotalProtein(meal: Meal): number {
    return meal.items.reduce((sum, item) => sum + (item.protein || 0), 0);
  }
}
