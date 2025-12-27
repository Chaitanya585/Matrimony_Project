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
