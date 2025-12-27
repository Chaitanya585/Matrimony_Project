import type { FitnessGoal, Gender } from '../models/index.js';
import type { Meal } from '../models/workout-meal.model.js';
import { getTargetCalories } from '../utils/calculations.js';

interface MealSet {
  breakfast: Meal;
  lunch: Meal;
  dinner: Meal;
  snack: Meal;
}

export function generateMealsForGoal(goal: FitnessGoal, weight: number, gender: Gender): MealSet {
  const targetCalories = getTargetCalories(goal, weight, gender);
  
  // Adjust portions based on goal
  const portionMultiplier = goal === 'muscle-gain' ? 1.15 : goal === 'weight-loss' ? 0.85 : 1;

  const meals: MealSet = {
    breakfast: {
      id: 'm1',
      type: 'breakfast',
      name: 'Power Breakfast',
      items: [
        { name: 'Oatmeal with Berries', calories: Math.round(300 * portionMultiplier), protein: 10, carbs: 50, fat: 6 },
        { name: 'Greek Yogurt', calories: Math.round(150 * portionMultiplier), protein: 15, carbs: 10, fat: 5 },
        { name: 'Almonds', calories: Math.round(100 * portionMultiplier), protein: 4, carbs: 4, fat: 9 }
      ],
      totalCalories: Math.round(550 * portionMultiplier),
      consumed: false
    },
    lunch: {
      id: 'm2',
      type: 'lunch',
      name: 'Balanced Lunch',
      items: [
        { name: 'Grilled Chicken Breast', calories: Math.round(250 * portionMultiplier), protein: 40, carbs: 0, fat: 8 },
        { name: 'Brown Rice', calories: Math.round(200 * portionMultiplier), protein: 5, carbs: 45, fat: 2 },
        { name: 'Mixed Vegetables', calories: Math.round(100 * portionMultiplier), protein: 4, carbs: 20, fat: 1 }
      ],
      totalCalories: Math.round(550 * portionMultiplier),
      consumed: false
    },
    dinner: {
      id: 'm3',
      type: 'dinner',
      name: 'Protein Dinner',
      items: [
        { name: 'Salmon Fillet', calories: Math.round(350 * portionMultiplier), protein: 35, carbs: 0, fat: 22 },
        { name: 'Quinoa', calories: Math.round(180 * portionMultiplier), protein: 6, carbs: 32, fat: 3 },
        { name: 'Steamed Broccoli', calories: Math.round(80 * portionMultiplier), protein: 5, carbs: 12, fat: 1 }
      ],
      totalCalories: Math.round(610 * portionMultiplier),
      consumed: false
    },
    snack: {
      id: 'm4',
      type: 'snack',
      name: 'Healthy Snacks',
      items: [
        { name: 'Protein Shake', calories: Math.round(200 * portionMultiplier), protein: 25, carbs: 10, fat: 5 },
        { name: 'Apple', calories: 95, protein: 0, carbs: 25, fat: 0 },
        { name: 'Peanut Butter', calories: Math.round(100 * portionMultiplier), protein: 4, carbs: 3, fat: 8 }
      ],
      totalCalories: Math.round(395 * portionMultiplier),
      consumed: false
    }
  };

  // Add extra snacks for muscle gain
  if (goal === 'muscle-gain') {
    meals.snack.items.push(
      { name: 'Cottage Cheese', calories: 120, protein: 14, carbs: 5, fat: 5 }
    );
    meals.snack.totalCalories += 120;
  }

  return meals;
}

export function generateDailyMeals(goal: FitnessGoal, weight: number, gender: Gender): Meal[] {
  const mealSet = generateMealsForGoal(goal, weight, gender);
  return [mealSet.breakfast, mealSet.lunch, mealSet.dinner, mealSet.snack];
}
