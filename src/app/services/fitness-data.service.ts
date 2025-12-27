import { Injectable, signal, computed, inject, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { 
  User, 
  FitnessGoal, 
  calculateBMI, 
  getTargetCalories,
  DayWorkout,
  WeeklyWorkout,
  Meal,
  DailyMealPlan,
  ProgressEntry,
  ProgressStats
} from '../models';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';

const API_BASE = '/api';

@Injectable({
  providedIn: 'root'
})
export class FitnessDataService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  
  // Current user ID from auth service
  private get currentUserId(): number {
    return this.authService.user()?.id ?? 0;
  }

  // User State
  private userSignal = signal<User>({
    id: 0,
    name: '',
    email: '',
    age: 0,
    gender: 'male',
    height: 0,
    weight: 0,
    goal: 'maintenance',
    avatarUrl: '',
    createdAt: new Date()
  });

  readonly user = this.userSignal.asReadonly();

  readonly userProfile = computed(() => {
    const user = this.userSignal();
    return {
      ...user,
      bmi: calculateBMI(user.weight, user.height),
      targetCalories: getTargetCalories(user.goal, user.weight, user.gender)
    };
  });

  // Weekly Workout State
  private weeklyWorkoutSignal = signal<WeeklyWorkout>(this.generateEmptyWeeklyWorkout());

  readonly weeklyWorkout = this.weeklyWorkoutSignal.asReadonly();

  // Daily Meal Plan State
  private dailyMealPlanSignal = signal<DailyMealPlan>(this.generateDailyMealPlan());

  readonly dailyMealPlan = this.dailyMealPlanSignal.asReadonly();

  // Progress History
  private progressHistorySignal = signal<ProgressEntry[]>(this.generateProgressHistory());

  readonly progressHistory = this.progressHistorySignal.asReadonly();

  readonly progressStats = computed<ProgressStats>(() => {
    const history = this.progressHistorySignal();
    const user = this.userSignal();
    
    if (history.length === 0) {
      return {
        totalWorkoutsCompleted: 0,
        totalWorkoutsPlanned: 0,
        averageCaloriesConsumed: 0,
        caloriesTarget: getTargetCalories(user.goal, user.weight, user.gender),
        goalAdherencePercentage: 0,
        weightChange: 0,
        currentWeight: user.weight,
        startingWeight: user.weight
      };
    }

    const totalWorkoutsCompleted = history.reduce((sum, e) => sum + e.workoutsCompleted, 0);
    const totalWorkoutsPlanned = history.reduce((sum, e) => sum + e.workoutsPlanned, 0);
    const avgCalories = Math.round(history.reduce((sum, e) => sum + e.caloriesConsumed, 0) / history.length);
    const startWeight = history[0].weight;
    const currentWeight = history[history.length - 1].weight;
    
    return {
      totalWorkoutsCompleted,
      totalWorkoutsPlanned,
      averageCaloriesConsumed: avgCalories,
      caloriesTarget: getTargetCalories(user.goal, user.weight, user.gender),
      goalAdherencePercentage: Math.round((totalWorkoutsCompleted / totalWorkoutsPlanned) * 100),
      weightChange: Math.round((currentWeight - startWeight) * 10) / 10,
      currentWeight,
      startingWeight: startWeight
    };
  });

  // API loading state
  private loadingSignal = signal<boolean>(false);
  readonly isLoading = this.loadingSignal.asReadonly();

  private errorSignal = signal<string | null>(null);
  readonly error = this.errorSignal.asReadonly();

  constructor() {
    // Watch for auth changes and reload data when user logs in
    effect(() => {
      const user = this.authService.user();
      if (user && user.id > 0) {
        this.loadAllData();
      }
    });
  }

  // Load all data from API
  async loadAllData(): Promise<void> {
    if (!this.currentUserId) return;
    
    await Promise.all([
      this.loadUserData(),
      this.loadWorkoutData(),
      this.loadMealData(),
      this.loadProgressData()
    ]);
  }

  // API Methods
  async loadUserData(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.http.get<any>(`${API_BASE}/users/${this.currentUserId}`)
      );
      
      if (response) {
        this.userSignal.set({
          id: response.id,
          name: response.name,
          email: response.email || '',
          age: response.age,
          gender: response.gender,
          height: Number(response.height),
          weight: Number(response.weight),
          goal: response.goal,
          avatarUrl: response.avatar_url || '',
          createdAt: new Date(response.created_at)
        });
      }
    } catch (error) {
      console.warn('Failed to load user from API, using local data:', error);
    }
  }

  async loadWorkoutData(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.http.get<any>(`${API_BASE}/workouts/${this.currentUserId}`)
      );
      
      if (response && response.days) {
        this.weeklyWorkoutSignal.set({
          weekNumber: response.weekNumber,
          startDate: new Date(response.startDate),
          endDate: new Date(response.endDate),
          days: response.days
        });
      }
    } catch (error) {
      console.error('Failed to load workouts from API:', error);
      // Generate empty workout structure instead of mock data
      this.weeklyWorkoutSignal.set(this.generateEmptyWeeklyWorkout());
    }
  }

  async loadMealData(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.http.get<any>(`${API_BASE}/meals/${this.currentUserId}`)
      );
      
      if (response) {
        this.dailyMealPlanSignal.set({
          date: new Date(response.date),
          meals: response.meals,
          targetCalories: response.targetCalories,
          consumedCalories: response.consumedCalories
        });
      }
    } catch (error) {
      console.warn('Failed to load meals from API, using local data:', error);
    }
  }

  async loadProgressData(): Promise<void> {
    if (!this.currentUserId) {
      console.warn('No user ID available, skipping progress data load');
      return;
    }
    
    try {
      console.log(`Loading progress data for user ${this.currentUserId}`);
      const response = await firstValueFrom(
        this.http.get<any[]>(`${API_BASE}/progress/${this.currentUserId}`)
      );
      
      console.log('Progress data received:', response);
      
      if (response && Array.isArray(response)) {
        if (response.length > 0) {
          this.progressHistorySignal.set(
            response.map(entry => ({
              date: new Date(entry.date),
              weight: Number(entry.weight),
              caloriesConsumed: entry.caloriesConsumed,
              caloriesTarget: entry.caloriesTarget,
              workoutsCompleted: entry.workoutsCompleted,
              workoutsPlanned: entry.workoutsPlanned
            }))
          );
          console.log('Progress history updated with', response.length, 'entries');
        } else {
          console.warn('No progress entries returned from API');
          this.progressHistorySignal.set([]);
        }
      } else {
        console.error('Invalid response format from progress API');
        this.progressHistorySignal.set([]);
      }
    } catch (error) {
      console.error('Failed to load progress from API:', error);
      this.progressHistorySignal.set([]);
    }
  }

  // User Actions
  async updateUser(updates: Partial<User>): Promise<void> {
    // Optimistically update local state
    this.userSignal.update(user => ({ ...user, ...updates }));
    
    // Update backend
    try {
      const apiUpdates: any = {};
      if (updates.name) apiUpdates.name = updates.name;
      if (updates.email) apiUpdates.email = updates.email;
      if (updates.age) apiUpdates.age = updates.age;
      if (updates.gender) apiUpdates.gender = updates.gender;
      if (updates.height) apiUpdates.height = updates.height;
      if (updates.weight) apiUpdates.weight = updates.weight;
      if (updates.goal) apiUpdates.goal = updates.goal;
      if (updates.avatarUrl) apiUpdates.avatar_url = updates.avatarUrl;

      await firstValueFrom(
        this.http.put(`${API_BASE}/users/${this.currentUserId}`, apiUpdates)
      );

      // If goal changed, reload workout and meal plans
      if (updates.goal) {
        await this.loadWorkoutData();
        await this.loadMealData();
      }
    } catch (error) {
      console.error('Failed to update user on server:', error);
      // Regenerate local data as fallback
      if (updates.goal) {
        this.weeklyWorkoutSignal.set(this.generateWeeklyWorkout(updates.goal));
        this.dailyMealPlanSignal.set(this.generateDailyMealPlan());
      }
    }
  }

  // Workout Actions
  async toggleExerciseComplete(dayIndex: number, exerciseId: string): Promise<void> {
    const week = this.weeklyWorkoutSignal();
    const day = week.days[dayIndex];
    const exercise = day.exercises.find(e => e.id === exerciseId);
    const newCompletedState = !exercise?.completed;

    // Optimistically update local state
    this.weeklyWorkoutSignal.update(w => {
      const newDays = [...w.days];
      const d = { ...newDays[dayIndex] };
      d.exercises = d.exercises.map(ex => 
        ex.id === exerciseId ? { ...ex, completed: !ex.completed } : ex
      );
      newDays[dayIndex] = d;
      return { ...w, days: newDays };
    });

    // Update backend
    try {
      await firstValueFrom(
        this.http.put(`${API_BASE}/workouts/${this.currentUserId}/exercise/${exerciseId}`, {
          day: day.day,
          completed: newCompletedState
        })
      );
      
      // Update today's progress entry
      await this.updateTodayProgress();
    } catch (error) {
      console.error('Failed to update exercise on server:', error);
    }
  }

  async addExerciseToDay(dayIndex: number, exercise: any): Promise<void> {
    // Optimistically update local state
    this.weeklyWorkoutSignal.update(w => {
      const newDays = [...w.days];
      const d = { ...newDays[dayIndex] };
      d.exercises = [...d.exercises, exercise];
      newDays[dayIndex] = d;
      return { ...w, days: newDays };
    });

    // Update backend
    try {
      const day = this.weeklyWorkoutSignal().days[dayIndex];
      await firstValueFrom(
        this.http.post(`${API_BASE}/workouts/${this.currentUserId}/exercise`, {
          day: day.day,
          exercise
        })
      );
    } catch (error) {
      console.error('Failed to add exercise to server:', error);
    }
  }

  async removeExerciseFromDay(dayIndex: number, exerciseId: string): Promise<void> {
    // Optimistically update local state
    this.weeklyWorkoutSignal.update(w => {
      const newDays = [...w.days];
      const d = { ...newDays[dayIndex] };
      d.exercises = d.exercises.filter(e => e.id !== exerciseId);
      newDays[dayIndex] = d;
      return { ...w, days: newDays };
    });

    // Update backend
    try {
      const day = this.weeklyWorkoutSignal().days[dayIndex];
      await firstValueFrom(
        this.http.delete(`${API_BASE}/workouts/${this.currentUserId}/exercise/${exerciseId}`, {
          body: { day: day.day }
        })
      );
    } catch (error) {
      console.error('Failed to remove exercise from server:', error);
    }
  }

  // Meal Actions
  async toggleMealConsumed(mealId: string): Promise<void> {
    const plan = this.dailyMealPlanSignal();
    const meal = plan.meals.find(m => m.id === mealId);
    const newConsumedState = !meal?.consumed;

    // Optimistically update local state
    this.dailyMealPlanSignal.update(p => {
      const newMeals = p.meals.map(m =>
        m.id === mealId ? { ...m, consumed: !m.consumed } : m
      );
      const consumedCalories = newMeals
        .filter(m => m.consumed)
        .reduce((sum, m) => sum + m.totalCalories, 0);
      return { ...p, meals: newMeals, consumedCalories };
    });

    // Update backend
    try {
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const todayName = dayNames[new Date().getDay()];

      await firstValueFrom(
        this.http.put(`${API_BASE}/meals/${this.currentUserId}/meal/${mealId}`, {
          day: todayName,
          consumed: newConsumedState
        })
      );
      
      // Update today's progress entry
      await this.updateTodayProgress();
    } catch (error) {
      console.error('Failed to update meal on server:', error);
    }
  }

  // Update today's progress entry with current workout and meal data
  private async updateTodayProgress(): Promise<void> {
    if (!this.currentUserId) return;
    
    try {
      const week = this.weeklyWorkoutSignal();
      const today = new Date().getDay();
      const todayIndex = today === 0 ? 6 : today - 1; // Convert to 0-6 (Mon-Sun)
      const todayWorkout = week.days[todayIndex];
      
      const workoutsCompleted = todayWorkout.exercises.filter(e => e.completed).length;
      const workoutsPlanned = todayWorkout.exercises.length;
      
      const mealPlan = this.dailyMealPlanSignal();
      const caloriesConsumed = mealPlan.consumedCalories;
      
      const user = this.userSignal();
      
      await firstValueFrom(
        this.http.post(`${API_BASE}/progress/${this.currentUserId}`, {
          weight: user.weight,
          caloriesConsumed,
          workoutsCompleted,
          workoutsPlanned
        })
      );
      
      // Reload progress data to reflect changes
      await this.loadProgressData();
    } catch (error) {
      console.error('Failed to update progress entry:', error);
    }
  }

  // Data Generation Methods
  private generateEmptyWeeklyWorkout(): WeeklyWorkout {
    const days: DayWorkout[] = [
      { day: 'Monday', dayShort: 'Mon', isRestDay: false, exercises: [] },
      { day: 'Tuesday', dayShort: 'Tue', isRestDay: false, exercises: [] },
      { day: 'Wednesday', dayShort: 'Wed', isRestDay: false, exercises: [] },
      { day: 'Thursday', dayShort: 'Thu', isRestDay: true, exercises: [] },
      { day: 'Friday', dayShort: 'Fri', isRestDay: false, exercises: [] },
      { day: 'Saturday', dayShort: 'Sat', isRestDay: false, exercises: [] },
      { day: 'Sunday', dayShort: 'Sun', isRestDay: true, exercises: [] }
    ];

    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - today.getDay() + 1);
    
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return {
      weekNumber: this.getWeekNumber(today),
      startDate: monday,
      endDate: sunday,
      days
    };
  }

  private generateWeeklyWorkout(goal?: FitnessGoal): WeeklyWorkout {
    const userGoal = goal || this.userSignal().goal;
    const exercises = this.getExercisesForGoal(userGoal);
    
    const days: DayWorkout[] = [
      { day: 'Monday', dayShort: 'Mon', isRestDay: false, exercises: exercises.push },
      { day: 'Tuesday', dayShort: 'Tue', isRestDay: false, exercises: exercises.cardio },
      { day: 'Wednesday', dayShort: 'Wed', isRestDay: false, exercises: exercises.pull },
      { day: 'Thursday', dayShort: 'Thu', isRestDay: true, exercises: [] },
      { day: 'Friday', dayShort: 'Fri', isRestDay: false, exercises: exercises.legs },
      { day: 'Saturday', dayShort: 'Sat', isRestDay: false, exercises: exercises.core },
      { day: 'Sunday', dayShort: 'Sun', isRestDay: true, exercises: [] }
    ];

    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - today.getDay() + 1);
    
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return {
      weekNumber: this.getWeekNumber(today),
      startDate: monday,
      endDate: sunday,
      days
    };
  }

  private getExercisesForGoal(goal: FitnessGoal) {
    const baseExercises = {
      push: [
        { id: 'p1', name: 'Push-ups', sets: 3, reps: 15, instructions: 'Keep your body straight. Lower chest to ground.', muscleGroup: 'Chest', completed: false },
        { id: 'p2', name: 'Dumbbell Shoulder Press', sets: 3, reps: 12, instructions: 'Press weights overhead, control the descent.', muscleGroup: 'Shoulders', completed: false },
        { id: 'p3', name: 'Tricep Dips', sets: 3, reps: 12, instructions: 'Lower body with elbows back, not flared.', muscleGroup: 'Triceps', completed: false },
        { id: 'p4', name: 'Chest Flyes', sets: 3, reps: 12, instructions: 'Wide arc motion, squeeze at the top.', muscleGroup: 'Chest', completed: false }
      ],
      pull: [
        { id: 'pl1', name: 'Pull-ups', sets: 3, reps: 10, instructions: 'Full range of motion, control the negative.', muscleGroup: 'Back', completed: false },
        { id: 'pl2', name: 'Bent-over Rows', sets: 3, reps: 12, instructions: 'Keep back flat, pull to lower chest.', muscleGroup: 'Back', completed: false },
        { id: 'pl3', name: 'Bicep Curls', sets: 3, reps: 15, instructions: 'Keep elbows stationary, full contraction.', muscleGroup: 'Biceps', completed: false },
        { id: 'pl4', name: 'Face Pulls', sets: 3, reps: 15, instructions: 'Pull to face level, squeeze shoulder blades.', muscleGroup: 'Rear Delts', completed: false }
      ],
      legs: [
        { id: 'l1', name: 'Squats', sets: 4, reps: 12, instructions: 'Depth to parallel, drive through heels.', muscleGroup: 'Quads', completed: false },
        { id: 'l2', name: 'Romanian Deadlifts', sets: 3, reps: 12, instructions: 'Hinge at hips, slight knee bend.', muscleGroup: 'Hamstrings', completed: false },
        { id: 'l3', name: 'Walking Lunges', sets: 3, reps: 10, instructions: 'Step forward, knee tracks over toe.', muscleGroup: 'Quads', completed: false },
        { id: 'l4', name: 'Calf Raises', sets: 3, reps: 20, instructions: 'Full stretch at bottom, squeeze at top.', muscleGroup: 'Calves', completed: false }
      ],
      cardio: [
        { id: 'c1', name: 'Running', duration: 30, instructions: 'Moderate pace, focus on breathing.', muscleGroup: 'Cardio', completed: false },
        { id: 'c2', name: 'Jump Rope', duration: 10, instructions: 'Stay on balls of feet, small jumps.', muscleGroup: 'Cardio', completed: false },
        { id: 'c3', name: 'Burpees', sets: 3, reps: 15, instructions: 'Explosive jump, chest to ground.', muscleGroup: 'Full Body', completed: false }
      ],
      core: [
        { id: 'co1', name: 'Plank', duration: 1, instructions: 'Hold position, keep hips level.', muscleGroup: 'Core', completed: false },
        { id: 'co2', name: 'Russian Twists', sets: 3, reps: 20, instructions: 'Rotate torso, keep feet elevated.', muscleGroup: 'Obliques', completed: false },
        { id: 'co3', name: 'Leg Raises', sets: 3, reps: 15, instructions: 'Control the descent, no swinging.', muscleGroup: 'Lower Abs', completed: false },
        { id: 'co4', name: 'Mountain Climbers', duration: 1, instructions: 'Drive knees to chest rapidly.', muscleGroup: 'Core', completed: false }
      ]
    };

    // Adjust based on goal
    if (goal === 'weight-loss') {
      // More cardio focus
      baseExercises.cardio.push(
        { id: 'c4', name: 'High Knees', duration: 5, instructions: 'Lift knees high, pump arms.', muscleGroup: 'Cardio', completed: false }
      );
    } else if (goal === 'muscle-gain') {
      // More strength focus
      baseExercises.push.push(
        { id: 'p5', name: 'Incline Press', sets: 4, reps: 10, instructions: 'Press at 45-degree angle.', muscleGroup: 'Upper Chest', completed: false }
      );
    }

    return baseExercises;
  }

  private generateDailyMealPlan(): DailyMealPlan {
    const user = this.userSignal();
    const targetCalories = getTargetCalories(user.goal, user.weight, user.gender);

    const meals: Meal[] = [
      {
        id: 'm1',
        type: 'breakfast',
        name: 'Power Breakfast',
        items: [
          { name: 'Oatmeal with Berries', calories: 300, protein: 10, carbs: 50, fat: 6 },
          { name: 'Greek Yogurt', calories: 150, protein: 15, carbs: 10, fat: 5 },
          { name: 'Almonds', calories: 100, protein: 4, carbs: 4, fat: 9 }
        ],
        totalCalories: 550,
        consumed: false
      },
      {
        id: 'm2',
        type: 'lunch',
        name: 'Balanced Lunch',
        items: [
          { name: 'Grilled Chicken Breast', calories: 250, protein: 40, carbs: 0, fat: 8 },
          { name: 'Brown Rice', calories: 200, protein: 5, carbs: 45, fat: 2 },
          { name: 'Mixed Vegetables', calories: 100, protein: 4, carbs: 20, fat: 1 }
        ],
        totalCalories: 550,
        consumed: false
      },
      {
        id: 'm3',
        type: 'dinner',
        name: 'Protein Dinner',
        items: [
          { name: 'Salmon Fillet', calories: 350, protein: 35, carbs: 0, fat: 22 },
          { name: 'Quinoa', calories: 180, protein: 6, carbs: 32, fat: 3 },
          { name: 'Steamed Broccoli', calories: 80, protein: 5, carbs: 12, fat: 1 }
        ],
        totalCalories: 610,
        consumed: false
      },
      {
        id: 'm4',
        type: 'snack',
        name: 'Healthy Snacks',
        items: [
          { name: 'Protein Shake', calories: 200, protein: 25, carbs: 10, fat: 5 },
          { name: 'Apple', calories: 95, protein: 0, carbs: 25, fat: 0 },
          { name: 'Peanut Butter', calories: 100, protein: 4, carbs: 3, fat: 8 }
        ],
        totalCalories: 395,
        consumed: false
      }
    ];

    return {
      date: new Date(),
      meals,
      targetCalories,
      consumedCalories: 0
    };
  }

  private generateProgressHistory(): ProgressEntry[] {
    // Return empty array - data should come from API
    return [];
  }

  private getWeekNumber(date: Date): number {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  }

  // Theme Management
  private darkModeSignal = signal<boolean>(false);
  readonly isDarkMode = this.darkModeSignal.asReadonly();

  toggleDarkMode(): void {
    this.darkModeSignal.update(v => !v);
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('dark-mode', this.darkModeSignal());
    }
  }

  setDarkMode(enabled: boolean): void {
    this.darkModeSignal.set(enabled);
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('dark-mode', enabled);
    }
  }
}
