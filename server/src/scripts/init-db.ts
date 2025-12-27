import pool from '../config/database.js';
import crypto from 'crypto';

const SECRET_KEY = process.env.JWT_SECRET || 'fitness-tracker-secret-key-change-in-production';

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + SECRET_KEY).digest('hex');
}

const createTablesSQL = `
-- Create Users table
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'trainer', 'admin') DEFAULT 'user',
  age INT NOT NULL,
  gender ENUM('male', 'female', 'other') NOT NULL,
  height DECIMAL(5,2) NOT NULL COMMENT 'Height in cm',
  weight DECIMAL(5,2) NOT NULL COMMENT 'Weight in kg',
  goal ENUM('weight-loss', 'muscle-gain', 'maintenance') NOT NULL,
  avatar_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_goal (goal),
  INDEX idx_email (email),
  INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create WorkoutMealPlans table
CREATE TABLE IF NOT EXISTS workout_meal_plans (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  day ENUM('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday') NOT NULL,
  exercises JSON NOT NULL COMMENT 'Array of exercise objects',
  meals JSON NOT NULL COMMENT 'Array of meal objects with calorie details',
  completed_status JSON NOT NULL COMMENT 'Tracking completed exercises and meals',
  week_start_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_day (user_id, day),
  INDEX idx_week_start (week_start_date),
  UNIQUE KEY unique_user_day_week (user_id, day, week_start_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create Progress table for tracking history
CREATE TABLE IF NOT EXISTS progress_entries (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  date DATE NOT NULL,
  weight DECIMAL(5,2) NOT NULL,
  calories_consumed INT DEFAULT 0,
  calories_target INT NOT NULL,
  workouts_completed INT DEFAULT 0,
  workouts_planned INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_date (user_id, date),
  INDEX idx_user_date (user_id, date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

async function initDatabase(): Promise<void> {
  console.log('🚀 Initializing database...');
  
  try {
    // Create database if it doesn't exist
    const tempPool = await import('mysql2/promise').then(mysql => 
      mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306'),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
      })
    );

    await tempPool.execute(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'fitness_tracker'}\``
    );
    console.log('✅ Database created/verified');
    await tempPool.end();

    // Create tables
    const statements = createTablesSQL.split(';').filter(s => s.trim());
    for (const statement of statements) {
      if (statement.trim()) {
        await pool.execute(statement);
      }
    }
    console.log('✅ Tables created successfully');

    // Insert sample user if none exists
    const [users] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const userCount = (users as any)[0].count;

    if (userCount === 0) {
      // Create a demo user with password "demo123"
      const demoPassword = hashPassword('demo123');
      await pool.execute(`
        INSERT INTO users (name, email, password_hash, role, age, gender, height, weight, goal)
        VALUES ('Chaitanya Lakshmi', 'chaitanya@gmail.com', ?, 'user', 28, 'female', 178, 75, 'muscle-gain')
      `, [demoPassword]);
      console.log('✅ Demo user created (email: chaitanya@gmail.com, password: demo123)');

      // Create an admin user with password "admin123"
      const adminPassword = hashPassword('admin123');
      await pool.execute(`
        INSERT INTO users (name, email, password_hash, role, age, gender, height, weight, goal)
        VALUES ('Trainer Lakshmi', 'trainer.lakshmi@gmail.com', ?, 'admin', 30, 'female', 180, 80, 'maintenance')
      `, [adminPassword]);
      console.log('✅ Admin user created (email: trainer.lakshmi@gmail.com, password: admin123)');
    }

    console.log('🎉 Database initialization complete!');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

initDatabase()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
