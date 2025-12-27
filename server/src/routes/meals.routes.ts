import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../config/database.js';
import { generateDailyMeals } from '../services/meal.service.js';
import { getWeekStartDate, getTargetCalories } from '../utils/calculations.js';
import type { User } from '../models/index.js';

const router = Router();

// GET /api/meals/:userId - Get daily meal plan for user
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const today = new Date();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayName = dayNames[today.getDay()];
    
    const weekStart = getWeekStartDate(today);
    const weekStartStr = weekStart.toISOString().split('T')[0];

    // Check if user exists
    const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    const users = userRows as User[];
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    const targetCalories = getTargetCalories(user.goal, Number(user.weight), user.gender);

    // Get meal plan for today
    const [planRows] = await pool.execute(
      `SELECT * FROM workout_meal_plans WHERE user_id = ? AND day = ? AND week_start_date = ?`,
      [userId, todayName, weekStartStr]
    );

    let plans = planRows as any[];

    // If no plan exists for today, create it
    if (plans.length === 0) {
      const dailyMeals = generateDailyMeals(user.goal, Number(user.weight), user.gender);
      const { generateWeeklyWorkoutDays } = await import('../services/workout.service.js');
      const workoutDays = generateWeeklyWorkoutDays(user.goal);
      const todayWorkout = workoutDays.find(d => d.day === todayName);

      await pool.execute(
        `INSERT INTO workout_meal_plans (user_id, day, exercises, meals, completed_status, week_start_date)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          todayName,
          JSON.stringify(todayWorkout?.exercises || []),
          JSON.stringify(dailyMeals),
          JSON.stringify({ exercises: {}, meals: {} }),
          weekStartStr
        ]
      );

      const [newPlanRows] = await pool.execute(
        `SELECT * FROM workout_meal_plans WHERE user_id = ? AND day = ? AND week_start_date = ?`,
        [userId, todayName, weekStartStr]
      );
      plans = newPlanRows as any[];
    }

    const plan = plans[0];
    const meals = typeof plan.meals === 'string' ? JSON.parse(plan.meals) : plan.meals;
    const completedStatus = typeof plan.completed_status === 'string'
      ? JSON.parse(plan.completed_status)
      : plan.completed_status;

    // Apply consumed status to meals
    const mealsWithStatus = meals.map((meal: any) => ({
      ...meal,
      consumed: completedStatus.meals?.[meal.id] || false
    }));

    // Calculate consumed calories
    const consumedCalories = mealsWithStatus
      .filter((m: any) => m.consumed)
      .reduce((sum: number, m: any) => sum + m.totalCalories, 0);

    res.json({
      date: today,
      meals: mealsWithStatus,
      targetCalories,
      consumedCalories
    });
  } catch (error) {
    console.error('Error fetching meals:', error);
    res.status(500).json({ error: 'Failed to fetch meals' });
  }
});

// GET /api/meals/:userId/week - Get full week meal plans
router.get('/:userId/week', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const weekStart = getWeekStartDate(new Date());
    const weekStartStr = weekStart.toISOString().split('T')[0];

    const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    const users = userRows as User[];
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    const targetCalories = getTargetCalories(user.goal, Number(user.weight), user.gender);

    const [planRows] = await pool.execute(
      `SELECT * FROM workout_meal_plans 
       WHERE user_id = ? AND week_start_date = ?
       ORDER BY FIELD(day, 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')`,
      [userId, weekStartStr]
    );

    const plans = planRows as any[];

    const weekMeals = plans.map(plan => {
      const meals = typeof plan.meals === 'string' ? JSON.parse(plan.meals) : plan.meals;
      const completedStatus = typeof plan.completed_status === 'string'
        ? JSON.parse(plan.completed_status)
        : plan.completed_status;

      const mealsWithStatus = meals.map((meal: any) => ({
        ...meal,
        consumed: completedStatus.meals?.[meal.id] || false
      }));

      const consumedCalories = mealsWithStatus
        .filter((m: any) => m.consumed)
        .reduce((sum: number, m: any) => sum + m.totalCalories, 0);

      return {
        day: plan.day,
        meals: mealsWithStatus,
        targetCalories,
        consumedCalories
      };
    });

    res.json(weekMeals);
  } catch (error) {
    console.error('Error fetching weekly meals:', error);
    res.status(500).json({ error: 'Failed to fetch weekly meals' });
  }
});

// PUT /api/meals/:userId/meal/:mealId - Toggle meal consumed status
router.put('/:userId/meal/:mealId', async (req: Request, res: Response) => {
  try {
    const { userId, mealId } = req.params;
    const { day, consumed } = req.body;

    const today = new Date();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const targetDay = day || dayNames[today.getDay()];
    
    const weekStart = getWeekStartDate(today);
    const weekStartStr = weekStart.toISOString().split('T')[0];

    // Get the current plan
    const [planRows] = await pool.execute(
      `SELECT * FROM workout_meal_plans WHERE user_id = ? AND day = ? AND week_start_date = ?`,
      [userId, targetDay, weekStartStr]
    );

    const plans = planRows as any[];
    if (plans.length === 0) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    const plan = plans[0];
    const completedStatus = typeof plan.completed_status === 'string'
      ? JSON.parse(plan.completed_status)
      : plan.completed_status;

    // Toggle meal consumed status
    if (!completedStatus.meals) {
      completedStatus.meals = {};
    }
    completedStatus.meals[mealId] = consumed !== undefined ? consumed : !completedStatus.meals[mealId];

    // Update the plan
    await pool.execute(
      `UPDATE workout_meal_plans SET completed_status = ? WHERE id = ?`,
      [JSON.stringify(completedStatus), plan.id]
    );

    res.json({ 
      success: true, 
      mealId, 
      consumed: completedStatus.meals[mealId] 
    });
  } catch (error) {
    console.error('Error updating meal:', error);
    res.status(500).json({ error: 'Failed to update meal' });
  }
});

export default router;
