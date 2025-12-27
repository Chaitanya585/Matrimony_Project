export type FitnessGoal = 'weight-loss' | 'muscle-gain' | 'maintenance';

export interface User {
  id: number;
  name: string;
  email: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  height: number; // in cm
  weight: number; // in kg
  goal: FitnessGoal;
  avatarUrl?: string;
  createdAt: Date;
}

export interface UserProfile extends User {
  bmi: number;
  targetCalories: number;
}

export function calculateBMI(weight: number, height: number): number {
  const heightInMeters = height / 100;
  return Math.round((weight / (heightInMeters * heightInMeters)) * 10) / 10;
}

export function getTargetCalories(goal: FitnessGoal, weight: number, gender: string): number {
  // Base metabolic rate (simplified Harris-Benedict equation)
  const baseCal = gender === 'male' ? weight * 24 : weight * 22;
  const activityMultiplier = 1.5;
  const maintenance = Math.round(baseCal * activityMultiplier);
  
  switch (goal) {
    case 'weight-loss':
      return maintenance - 500;
    case 'muscle-gain':
      return maintenance + 300;
    case 'maintenance':
    default:
      return maintenance;
  }
}

export function getGoalLabel(goal: FitnessGoal): string {
  switch (goal) {
    case 'weight-loss':
      return 'Weight Loss';
    case 'muscle-gain':
      return 'Muscle Gain';
    case 'maintenance':
      return 'Maintenance';
  }
}

export function getGoalClass(goal: FitnessGoal): string {
  switch (goal) {
    case 'weight-loss':
      return 'goal-weight-loss';
    case 'muscle-gain':
      return 'goal-muscle-gain';
    case 'maintenance':
      return 'goal-maintenance';
  }
}
