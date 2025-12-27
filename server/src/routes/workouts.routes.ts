import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../config/database.js';
import { generateWeeklyWorkoutDays } from '../services/workout.service.js';
import { getWeekStartDate, getWeekEndDate, getWeekNumber } from '../utils/calculations.js';
import type { User, FitnessGoal } from '../models/index.js';

const router = Router();

// GET /api/workouts/:userId - Get weekly workout for user
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const weekStart = getWeekStartDate(new Date());
    const weekStartStr = weekStart.toISOString().split('T')[0];

    // Check if user exists
    const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    const users = userRows as User[];
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];

    // Get workout plans for this week
    const [planRows] = await pool.execute(
      `SELECT * FROM workout_meal_plans 
       WHERE user_id = ? AND week_start_date = ?
       ORDER BY FIELD(day, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')`,
      [userId, weekStartStr]
    );

    let plans = planRows as any[];

    // If no plans exist for this week, generate them
    if (plans.length === 0) {
      const workoutDays = generateWeeklyWorkoutDays(user.goal);
      const { generateDailyMeals } = await import('../services/meal.service.js');
      const dailyMeals = generateDailyMeals(user.goal, Number(user.weight), user.gender);

      for (const dayPlan of workoutDays) {
        await pool.execute(
          `INSERT INTO workout_meal_plans (user_id, day, exercises, meals, completed_status, week_start_date)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
           exercises = VALUES(exercises),
           meals = VALUES(meals)`,
          [
            userId,
            dayPlan.day,
            JSON.stringify(dayPlan.exercises),
            JSON.stringify(dailyMeals),
            JSON.stringify({ exercises: {}, meals: {} }),
            weekStartStr
          ]
        );
      }

      // Fetch the newly created plans
      const [newPlanRows] = await pool.execute(
        `SELECT * FROM workout_meal_plans 
         WHERE user_id = ? AND week_start_date = ?
         ORDER BY FIELD(day, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')`,
        [userId, weekStartStr]
      );
      plans = newPlanRows as any[];
    }

    // Transform to frontend format
    const days = plans.map(plan => {
      const exercises = typeof plan.exercises === 'string' 
        ? JSON.parse(plan.exercises) 
        : plan.exercises;
      const completedStatus = typeof plan.completed_status === 'string'
        ? JSON.parse(plan.completed_status)
        : plan.completed_status;

      // Apply completed status to exercises
      const exercisesWithStatus = exercises.map((ex: any) => ({
        ...ex,
        completed: completedStatus.exercises?.[ex.id] || false
      }));

      const dayShortMap: Record<string, string> = {
        'Monday': 'Mon', 'Tuesday': 'Tue', 'Wednesday': 'Wed',
        'Thursday': 'Thu', 'Friday': 'Fri', 'Saturday': 'Sat', 'Sunday': 'Sun'
      };

      return {
        day: plan.day,
        dayShort: dayShortMap[plan.day] || plan.day.substring(0, 3),
        isRestDay: exercises.length === 0,
        exercises: exercisesWithStatus
      };
    });

    const weeklyWorkout = {
      weekNumber: getWeekNumber(new Date()),
      startDate: weekStart,
      endDate: getWeekEndDate(weekStart),
      days
    };

    res.json(weeklyWorkout);
  } catch (error) {
    console.error('Error fetching workouts:', error);
    res.status(500).json({ error: 'Failed to fetch workouts' });
  }
});

// PUT /api/workouts/:userId/exercise/:exerciseId - Toggle exercise completion
router.put('/:userId/exercise/:exerciseId', async (req: Request, res: Response) => {
  try {
    const { userId, exerciseId } = req.params;
    const { day, completed } = req.body;

    const weekStart = getWeekStartDate(new Date());
    const weekStartStr = weekStart.toISOString().split('T')[0];

    // Get the current plan
    const [planRows] = await pool.execute(
      `SELECT * FROM workout_meal_plans WHERE user_id = ? AND day = ? AND week_start_date = ?`,
      [userId, day, weekStartStr]
    );

    const plans = planRows as any[];
    if (plans.length === 0) {
      return res.status(404).json({ error: 'Workout plan not found' });
    }

    const plan = plans[0];
    const completedStatus = typeof plan.completed_status === 'string'
      ? JSON.parse(plan.completed_status)
      : plan.completed_status;

    // Toggle exercise completion
    if (!completedStatus.exercises) {
      completedStatus.exercises = {};
    }
    completedStatus.exercises[exerciseId] = completed !== undefined ? completed : !completedStatus.exercises[exerciseId];

    // Update the plan
    await pool.execute(
      `UPDATE workout_meal_plans SET completed_status = ? WHERE id = ?`,
      [JSON.stringify(completedStatus), plan.id]
    );

    res.json({ 
      success: true, 
      exerciseId, 
      completed: completedStatus.exercises[exerciseId] 
    });
  } catch (error) {
    console.error('Error updating exercise:', error);
    res.status(500).json({ error: 'Failed to update exercise' });
  }
});

// POST /api/workouts/:userId/regenerate - Regenerate workout plan
router.post('/:userId/regenerate', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    const users = userRows as User[];
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    const weekStart = getWeekStartDate(new Date());
    const weekStartStr = weekStart.toISOString().split('T')[0];

    // Delete existing plans for this week
    await pool.execute(
      'DELETE FROM workout_meal_plans WHERE user_id = ? AND week_start_date = ?',
      [userId, weekStartStr]
    );

    // Generate new plans
    const workoutDays = generateWeeklyWorkoutDays(user.goal);
    const { generateDailyMeals } = await import('../services/meal.service.js');
    const dailyMeals = generateDailyMeals(user.goal, Number(user.weight), user.gender);

    for (const dayPlan of workoutDays) {
      await pool.execute(
        `INSERT INTO workout_meal_plans (user_id, day, exercises, meals, completed_status, week_start_date)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
         exercises = VALUES(exercises),
         meals = VALUES(meals)`,
        [
          userId,
          dayPlan.day,
          JSON.stringify(dayPlan.exercises),
          JSON.stringify(dailyMeals),
          JSON.stringify({ exercises: {}, meals: {} }),
          weekStartStr
        ]
      );
    }

    res.json({ success: true, message: 'Workout plan regenerated' });
  } catch (error) {
    console.error('Error regenerating workouts:', error);
    res.status(500).json({ error: 'Failed to regenerate workouts' });
  }
});

// POST /api/workouts/:userId/exercise - Add exercise to a day
router.post('/:userId/exercise', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { day, exercise } = req.body;

    if (!day || !exercise) {
      return res.status(400).json({ error: 'Day and exercise are required' });
    }

    const weekStart = getWeekStartDate(new Date());
    const weekStartStr = weekStart.toISOString().split('T')[0];

    // Get the current plan for this day
    const [planRows] = await pool.execute(
      `SELECT * FROM workout_meal_plans WHERE user_id = ? AND day = ? AND week_start_date = ?`,
      [userId, day, weekStartStr]
    );

    const plans = planRows as any[];
    if (plans.length === 0) {
      return res.status(404).json({ error: 'Workout plan not found for this day' });
    }

    const plan = plans[0];
    const exercises = typeof plan.exercises === 'string' 
      ? JSON.parse(plan.exercises) 
      : plan.exercises;

    // Add the new exercise
    exercises.push(exercise);

    // Update the plan
    await pool.execute(
      `UPDATE workout_meal_plans SET exercises = ? WHERE id = ?`,
      [JSON.stringify(exercises), plan.id]
    );

    res.json({ 
      success: true, 
      message: 'Exercise added successfully',
      exercise 
    });
  } catch (error) {
    console.error('Error adding exercise:', error);
    res.status(500).json({ error: 'Failed to add exercise' });
  }
});

export default router;
