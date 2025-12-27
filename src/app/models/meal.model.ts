export interface MealItem {
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

export interface Meal {
  id: string;
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  items: MealItem[];
  totalCalories: number;
  consumed: boolean;
}

export interface DailyMealPlan {
  date: Date;
  meals: Meal[];
  targetCalories: number;
  consumedCalories: number;
}

export function calculateConsumedCalories(meals: Meal[]): number {
  return meals
    .filter(m => m.consumed)
    .reduce((total, meal) => total + meal.totalCalories, 0);
}

export function calculateTotalPlannedCalories(meals: Meal[]): number {
  return meals.reduce((total, meal) => total + meal.totalCalories, 0);
}

export function getCalorieProgress(consumed: number, target: number): { percentage: number; status: 'green' | 'orange' | 'red' } {
  const percentage = Math.min((consumed / target) * 100, 100);
  
  if (consumed > target) {
    return { percentage: 100, status: 'red' };
  } else if (consumed > target * 0.85) {
    return { percentage, status: 'orange' };
  }
  return { percentage, status: 'green' };
}

export function getMealTypeIcon(type: Meal['type']): string {
  switch (type) {
    case 'breakfast':
      return 'wb_sunny';
    case 'lunch':
      return 'restaurant';
    case 'dinner':
      return 'nightlight';
    case 'snack':
      return 'local_cafe';
  }
}

export function getMealTypeLabel(type: Meal['type']): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}
