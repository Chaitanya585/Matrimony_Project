import { Router } from 'express';
import type { Request, Response } from 'express';
import pool from '../config/database.js';
import { getTargetCalories, getWeekStartDate } from '../utils/calculations.js';
import type { User } from '../models/index.js';
import type { ProgressEntry, ProgressStats } from '../models/progress.model.js';

const router = Router();

// GET /api/progress/:userId - Get progress history for user
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { days = 30 } = req.query;

    console.log(`Fetching progress for user ${userId}`);

    // Check if user exists
    const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    const users = userRows as User[];
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    const targetCalories = getTargetCalories(user.goal, Number(user.weight), user.gender);

    // Get progress entries
    const [progressRows] = await pool.execute(
      `SELECT * FROM progress_entries 
       WHERE user_id = ? 
       ORDER BY date DESC 
       LIMIT ?`,
      [userId, Number(days)]
    );

    let entries = (progressRows as any[]).reverse();
    console.log(`Found ${entries.length} existing progress entries for user ${userId}`);

    // If no entries exist, generate sample data
    if (entries.length === 0) {
      console.log(`Generating sample progress data for user ${userId}`);
      entries = await generateProgressHistory(userId, user, targetCalories);
      console.log(`Generated ${entries.length} sample progress entries`);
    }

    // Transform to frontend format
    const progressHistory: ProgressEntry[] = entries.map(entry => ({
      date: new Date(entry.date),
      weight: Number(entry.weight),
      caloriesConsumed: entry.calories_consumed,
      caloriesTarget: entry.calories_target,
      workoutsCompleted: entry.workouts_completed,
      workoutsPlanned: entry.workouts_planned
    }));

    console.log(`Returning ${progressHistory.length} progress entries`);
    res.json(progressHistory);
  } catch (error) {
    console.error('Error fetching progress:', error);
    res.status(500).json({ error: 'Failed to fetch progress' });
  }
});

// GET /api/progress/:userId/stats - Get progress statistics
router.get('/:userId/stats', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    const users = userRows as User[];
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    const targetCalories = getTargetCalories(user.goal, Number(user.weight), user.gender);

    // Get all progress entries
    const [progressRows] = await pool.execute(
      `SELECT * FROM progress_entries WHERE user_id = ? ORDER BY date ASC`,
      [userId]
    );

    let entries = progressRows as any[];

    // Generate sample data if none exists
    if (entries.length === 0) {
      entries = await generateProgressHistory(userId, user, targetCalories);
    }

    if (entries.length === 0) {
      return res.json({
        totalWorkoutsCompleted: 0,
        totalWorkoutsPlanned: 0,
        averageCaloriesConsumed: 0,
        caloriesTarget: targetCalories,
        goalAdherencePercentage: 0,
        weightChange: 0,
        currentWeight: Number(user.weight),
        startingWeight: Number(user.weight)
      });
    }

    const totalWorkoutsCompleted = entries.reduce((sum, e) => sum + e.workouts_completed, 0);
    const totalWorkoutsPlanned = entries.reduce((sum, e) => sum + e.workouts_planned, 0);
    const avgCalories = Math.round(entries.reduce((sum, e) => sum + e.calories_consumed, 0) / entries.length);
    const startWeight = Number(entries[0].weight);
    const currentWeight = Number(entries[entries.length - 1].weight);

    const stats: ProgressStats = {
      totalWorkoutsCompleted,
      totalWorkoutsPlanned,
      averageCaloriesConsumed: avgCalories,
      caloriesTarget: targetCalories,
      goalAdherencePercentage: totalWorkoutsPlanned > 0 
        ? Math.round((totalWorkoutsCompleted / totalWorkoutsPlanned) * 100) 
        : 0,
      weightChange: Math.round((currentWeight - startWeight) * 10) / 10,
      currentWeight,
      startingWeight: startWeight
    };

    res.json(stats);
  } catch (error) {
    console.error('Error fetching progress stats:', error);
    res.status(500).json({ error: 'Failed to fetch progress stats' });
  }
});

// POST /api/progress/:userId - Add progress entry
router.post('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { weight, caloriesConsumed, workoutsCompleted, workoutsPlanned } = req.body;

    const [userRows] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
    const users = userRows as User[];
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    const targetCalories = getTargetCalories(user.goal, Number(user.weight), user.gender);
    const today = new Date().toISOString().split('T')[0];

    // Upsert progress entry
    await pool.execute(
      `INSERT INTO progress_entries (user_id, date, weight, calories_consumed, calories_target, workouts_completed, workouts_planned)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       weight = VALUES(weight),
       calories_consumed = VALUES(calories_consumed),
       workouts_completed = VALUES(workouts_completed),
       workouts_planned = VALUES(workouts_planned)`,
      [
        userId,
        today,
        weight || user.weight,
        caloriesConsumed || 0,
        targetCalories,
        workoutsCompleted || 0,
        workoutsPlanned || 0
      ]
    );

    // Also update user's weight if provided
    if (weight) {
      await pool.execute('UPDATE users SET weight = ? WHERE id = ?', [weight, userId]);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error adding progress entry:', error);
    res.status(500).json({ error: 'Failed to add progress entry' });
  }
});

// Helper function to generate sample progress history
async function generateProgressHistory(userId: string | number, user: User, targetCalories: number): Promise<any[]> {
  const entries: any[] = [];
  const today = new Date();
  let weight = Number(user.weight) + 2; // Started a bit higher

  for (let i = 30; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Simulate gradual progress
    if (i % 3 === 0 && user.goal === 'weight-loss') {
      weight = Math.max(Number(user.weight) - 1, weight - 0.2);
    } else if (i % 3 === 0 && user.goal === 'muscle-gain') {
      weight = Math.min(Number(user.weight) + 3, weight + 0.1);
    }

    const workoutsPlanned = date.getDay() === 0 || date.getDay() === 4 ? 0 : 1;
    const workoutsCompleted = Math.random() > 0.3 ? workoutsPlanned : 0;
    const caloriesConsumed = 1800 + Math.floor(Math.random() * 400);

    entries.push({
      user_id: userId,
      date: dateStr,
      weight: Math.round(weight * 10) / 10,
      calories_consumed: caloriesConsumed,
      calories_target: targetCalories,
      workouts_completed: workoutsCompleted,
      workouts_planned: workoutsPlanned
    });

    // Insert into database
    try {
      await pool.execute(
        `INSERT IGNORE INTO progress_entries (user_id, date, weight, calories_consumed, calories_target, workouts_completed, workouts_planned)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, dateStr, Math.round(weight * 10) / 10, caloriesConsumed, targetCalories, workoutsCompleted, workoutsPlanned]
      );
    } catch (e) {
      // Ignore duplicate key errors
    }
  }

  return entries;
}

export default router;
