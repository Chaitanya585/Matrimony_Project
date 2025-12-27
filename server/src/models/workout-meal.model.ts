export interface Exercise {
  id: string;
  name: string;
  duration?: number;
  reps?: number;
  sets?: number;
  instructions: string;
  muscleGroup: string;
  completed: boolean;
}

export interface Meal {
  id: string;
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  items: MealItem[];
  totalCalories: number;
  consumed: boolean;
}

export interface MealItem {
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

export interface DayPlan {
  day: string;
  dayShort: string;
  isRestDay: boolean;
  exercises: Exercise[];
}

export interface WorkoutMealPlan {
  id: number;
  user_id: number;
  day: string;
  exercises: Exercise[];
  meals: Meal[];
  completed_status: {
    exercises: Record<string, boolean>;
    meals: Record<string, boolean>;
  };
}

export interface WeeklyWorkout {
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  days: DayPlan[];
}

export interface DailyMealPlan {
  date: Date;
  meals: Meal[];
  targetCalories: number;
  consumedCalories: number;
}
