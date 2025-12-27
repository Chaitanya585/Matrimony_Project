export interface Exercise {
  id: string;
  name: string;
  duration?: number; // in minutes
  reps?: number;
  sets?: number;
  instructions: string | string[];
  muscleGroup: string;
  completed: boolean;
  gifUrl?: string; // For ExerciseDB exercises
  equipment?: string; // For ExerciseDB exercises
}

export interface DayWorkout {
  day: string;
  dayShort: string;
  isRestDay: boolean;
  exercises: Exercise[];
}

export interface WeeklyWorkout {
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  days: DayWorkout[];
}

export function calculateWorkoutCompletion(workout: DayWorkout): number {
  if (workout.isRestDay || workout.exercises.length === 0) return 100;
  const completed = workout.exercises.filter(e => e.completed).length;
  return Math.round((completed / workout.exercises.length) * 100);
}

export function getTotalExercisesCompleted(week: WeeklyWorkout): number {
  return week.days.reduce((total, day) => {
    return total + day.exercises.filter(e => e.completed).length;
  }, 0);
}

export function getTotalExercises(week: WeeklyWorkout): number {
  return week.days.reduce((total, day) => total + day.exercises.length, 0);
}
