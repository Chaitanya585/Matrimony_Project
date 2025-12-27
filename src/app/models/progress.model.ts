export interface ProgressEntry {
  date: Date;
  weight: number;
  caloriesConsumed: number;
  caloriesTarget: number;
  workoutsCompleted: number;
  workoutsPlanned: number;
}

export interface ProgressStats {
  totalWorkoutsCompleted: number;
  totalWorkoutsPlanned: number;
  averageCaloriesConsumed: number;
  caloriesTarget: number;
  goalAdherencePercentage: number;
  weightChange: number;
  currentWeight: number;
  startingWeight: number;
}

export function calculateGoalAdherence(stats: ProgressStats): number {
  const workoutAdherence = stats.totalWorkoutsPlanned > 0 
    ? (stats.totalWorkoutsCompleted / stats.totalWorkoutsPlanned) * 100 
    : 0;
  
  const calorieAdherence = stats.caloriesTarget > 0 
    ? Math.min(100, (1 - Math.abs(stats.averageCaloriesConsumed - stats.caloriesTarget) / stats.caloriesTarget) * 100)
    : 0;
  
  return Math.round((workoutAdherence + calorieAdherence) / 2);
}
