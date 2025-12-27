import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import pool from '../config/database.js';
import { z } from 'zod';
import crypto from 'crypto';
import type { User } from '../models/index.js';

const router = Router();

// Simple JWT-like token (in production, use proper JWT library)
const SECRET_KEY = process.env.JWT_SECRET || 'fitness-tracker-secret-key-change-in-production';

interface TokenPayload {
  userId: number;
  email: string;
  role: string;
  exp: number;
}

// Hash password using SHA-256 (in production, use bcrypt)
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + SECRET_KEY).digest('hex');
}

// Create token
function createToken(payload: Omit<TokenPayload, 'exp'>): string {
  const tokenPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
  };
  const data = JSON.stringify(tokenPayload);
  const signature = crypto.createHmac('sha256', SECRET_KEY).update(data).digest('hex');
  return Buffer.from(data).toString('base64') + '.' + signature;
}

// Verify token
function verifyToken(token: string): TokenPayload | null {
  try {
    const [dataB64, signature] = token.split('.');
    const data = Buffer.from(dataB64, 'base64').toString();
    const expectedSig = crypto.createHmac('sha256', SECRET_KEY).update(data).digest('hex');
    
    if (signature !== expectedSig) return null;
    
    const payload: TokenPayload = JSON.parse(data);
    if (payload.exp < Date.now()) return null;
    
    return payload;
  } catch {
    return null;
  }
}

// Validation schemas
const LoginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required')
});

const RegisterSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  age: z.number().int().min(13).max(120),
  gender: z.enum(['male', 'female', 'other']),
  height: z.number().positive().max(300),
  weight: z.number().positive().max(500),
  goal: z.enum(['weight-loss', 'muscle-gain', 'maintenance'])
});

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const validation = RegisterSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const { name, email, password, age, gender, height, weight, goal } = validation.data;

    // Check if email already exists
    const [existingUsers] = await pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if ((existingUsers as any[]).length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password and create user
    const passwordHash = hashPassword(password);

    const [result] = await pool.execute(
      `INSERT INTO users (name, email, password_hash, age, gender, height, weight, goal, role)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'user')`,
      [name, email, passwordHash, age, gender, height, weight, goal]
    );

    const userId = (result as any).insertId;

    // Generate workout and meal plans for new user
    const { generateWeeklyWorkoutDays } = await import('../services/workout.service.js');
    const { generateDailyMeals } = await import('../services/meal.service.js');
    const { getWeekStartDate } = await import('../utils/calculations.js');

    const weekStart = getWeekStartDate(new Date());
    const weekStartStr = weekStart.toISOString().split('T')[0];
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

    // Create token
    const token = createToken({
      userId,
      email,
      role: 'user'
    });

    res.status(201).json({
      token,
      user: {
        id: userId,
        name,
        email,
        role: 'user'
      },
      message: 'Registration successful'
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    console.log('Login request body:', req.body);
    console.log('Login request content-type:', req.headers['content-type']);
    
    const validation = LoginSchema.safeParse(req.body);
    
    if (!validation.success) {
      console.error('Login validation failed:', validation.error.errors);
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.error.errors 
      });
    }

    const { email, password } = validation.data;
    const passwordHash = hashPassword(password);

    const [users] = await pool.execute(
      'SELECT id, name, email, role FROM users WHERE email = ? AND password_hash = ?',
      [email, passwordHash]
    );

    const userList = users as any[];

    if (userList.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = userList[0];

    const token = createToken({
      userId: user.id,
      email: user.email,
      role: user.role || 'user'
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role || 'user'
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// GET /api/auth/validate
router.get('/validate', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ valid: false, error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    const payload = verifyToken(token);

    if (!payload) {
      return res.status(401).json({ valid: false, error: 'Invalid or expired token' });
    }

    // Fetch fresh user data
    const [users] = await pool.execute(
      'SELECT id, name, email, role FROM users WHERE id = ?',
      [payload.userId]
    );

    const userList = users as any[];

    if (userList.length === 0) {
      return res.status(401).json({ valid: false, error: 'User not found' });
    }

    const user = userList[0];

    res.json({
      valid: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role || 'user'
      }
    });
  } catch (error) {
    console.error('Token validation error:', error);
    res.status(500).json({ valid: false, error: 'Validation failed' });
  }
});

// Middleware to extract user from token
export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const payload = verifyToken(token);
    
    if (payload) {
      (req as any).user = {
        id: payload.userId,
        email: payload.email,
        role: payload.role
      };
    }
  }
  
  next();
}

// Middleware to require authentication
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!(req as any).user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

// Middleware to require admin role
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!(req as any).user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if ((req as any).user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

export default router;
