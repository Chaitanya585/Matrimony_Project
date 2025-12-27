import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../config/database.js';
import { CreateUserSchema, UpdateUserSchema } from '../validation/schemas.js';
import { calculateBMI, getTargetCalories } from '../utils/calculations.js';
import { generateWeeklyWorkoutDays } from '../services/workout.service.js';
import { generateDailyMeals } from '../services/meal.service.js';
import { getWeekStartDate } from '../utils/calculations.js';
import type { User, FitnessGoal, Gender } from '../models/index.js';

const router = Router();

// GET /api/users - Get all users
router.get('/', async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM users ORDER BY created_at DESC');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET /api/users/:id - Get user by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.params.id]);
    const users = rows as User[];
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    const userProfile = {
      ...user,
      bmi: calculateBMI(Number(user.weight), Number(user.height)),
      targetCalories: getTargetCalories(user.goal, Number(user.weight), user.gender)
    };

    res.json(userProfile);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// POST /api/users - Create new user
router.post('/', async (req: Request, res: Response) => {
  try {
    const validation = CreateUserSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const { name, email, age, gender, height, weight, goal, avatar_url } = validation.data;

    const [result] = await pool.execute(
      `INSERT INTO users (name, email, age, gender, height, weight, goal, avatar_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email || null, age, gender, height, weight, goal, avatar_url || null]
    );

    const insertId = (result as any).insertId;

    // Generate initial workout and meal plans for the new user
    await generatePlansForUser(insertId, goal as FitnessGoal, weight, gender as Gender);

    const [newUser] = await pool.execute('SELECT * FROM users WHERE id = ?', [insertId]);
    res.status(201).json((newUser as User[])[0]);
  } catch (error: any) {
    console.error('Error creating user:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// PUT /api/users/:id - Update user
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const validation = UpdateUserSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const updates = validation.data;
    const fields: string[] = [];
    const values: any[] = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    });

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(req.params.id);

    await pool.execute(
      `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    // If goal changed, regenerate plans
    if (updates.goal) {
      const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.params.id]);
      const user = (userRows as User[])[0];
      if (user) {
        await generatePlansForUser(
          user.id, 
          updates.goal as FitnessGoal, 
          Number(updates.weight || user.weight), 
          (updates.gender || user.gender) as Gender
        );
      }
    }

    const [updatedUser] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.params.id]);
    const users = updatedUser as User[];
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    res.json({
      ...user,
      bmi: calculateBMI(Number(user.weight), Number(user.height)),
      targetCalories: getTargetCalories(user.goal, Number(user.weight), user.gender)
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// DELETE /api/users/:id - Delete user
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const [result] = await pool.execute('DELETE FROM users WHERE id = ?', [req.params.id]);
    
    if ((result as any).affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Helper function to generate workout and meal plans
async function generatePlansForUser(
  userId: number, 
  goal: FitnessGoal, 
  weight: number, 
  gender: Gender
): Promise<void> {
  const weekStart = getWeekStartDate(new Date());
  const weekStartStr = weekStart.toISOString().split('T')[0];

  // Delete existing plans for this week
  await pool.execute(
    'DELETE FROM workout_meal_plans WHERE user_id = ? AND week_start_date = ?',
    [userId, weekStartStr]
  );

  const workoutDays = generateWeeklyWorkoutDays(goal);
  const dailyMeals = generateDailyMeals(goal, weight, gender);

  for (const dayPlan of workoutDays) {
    await pool.execute(
      `INSERT INTO workout_meal_plans (user_id, day, exercises, meals, completed_status, week_start_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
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
}

export default router;
