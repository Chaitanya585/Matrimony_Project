import type { FitnessGoal, Gender } from '../models/index.js';

export function calculateBMI(weight: number, height: number): number {
  const heightInMeters = height / 100;
  return Math.round((weight / (heightInMeters * heightInMeters)) * 10) / 10;
}

export function getTargetCalories(goal: FitnessGoal, weight: number, gender: Gender): number {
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

export function getWeekNumber(date: Date): number {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
}

export function getWeekStartDate(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getWeekEndDate(startDate: Date): Date {
  const d = new Date(startDate);
  d.setDate(d.getDate() + 6);
  return d;
}
