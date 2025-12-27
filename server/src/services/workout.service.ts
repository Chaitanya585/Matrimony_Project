import type { FitnessGoal } from '../models/index.js';
import type { Exercise, DayPlan } from '../models/workout-meal.model.js';

interface ExerciseSet {
  push: Exercise[];
  pull: Exercise[];
  legs: Exercise[];
  cardio: Exercise[];
  core: Exercise[];
}

export function generateExercisesForGoal(goal: FitnessGoal): ExerciseSet {
  const baseExercises: ExerciseSet = {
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
    baseExercises.cardio.push(
      { id: 'c4', name: 'High Knees', duration: 5, instructions: 'Lift knees high, pump arms.', muscleGroup: 'Cardio', completed: false },
      { id: 'c5', name: 'Jumping Jacks', duration: 5, instructions: 'Full range of motion, keep rhythm.', muscleGroup: 'Cardio', completed: false }
    );
  } else if (goal === 'muscle-gain') {
    baseExercises.push.push(
      { id: 'p5', name: 'Incline Press', sets: 4, reps: 10, instructions: 'Press at 45-degree angle.', muscleGroup: 'Upper Chest', completed: false }
    );
    baseExercises.pull.push(
      { id: 'pl5', name: 'Lat Pulldowns', sets: 4, reps: 10, instructions: 'Wide grip, pull to upper chest.', muscleGroup: 'Lats', completed: false }
    );
    baseExercises.legs.push(
      { id: 'l5', name: 'Leg Press', sets: 4, reps: 12, instructions: 'Full range of motion, control the weight.', muscleGroup: 'Quads', completed: false }
    );
  }

  return baseExercises;
}

export function generateWeeklyWorkoutDays(goal: FitnessGoal): DayPlan[] {
  const exercises = generateExercisesForGoal(goal);
  
  return [
    { day: 'Monday', dayShort: 'Mon', isRestDay: false, exercises: exercises.push },
    { day: 'Tuesday', dayShort: 'Tue', isRestDay: false, exercises: exercises.cardio },
    { day: 'Wednesday', dayShort: 'Wed', isRestDay: false, exercises: exercises.pull },
    { day: 'Thursday', dayShort: 'Thu', isRestDay: true, exercises: [] },
    { day: 'Friday', dayShort: 'Fri', isRestDay: false, exercises: exercises.legs },
    { day: 'Saturday', dayShort: 'Sat', isRestDay: false, exercises: exercises.core },
    { day: 'Sunday', dayShort: 'Sun', isRestDay: true, exercises: [] }
  ];
}
