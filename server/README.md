# Fitness Tracker Backend

Express.js + TypeScript backend for the Smart Fitness Routine & Meal Planner application.

## Prerequisites

- Node.js 18+ or Bun
- MySQL 8.0+

## Setup

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Configure Environment

Copy the example environment file and update with your MySQL credentials:

```bash
cp .env.example .env
```

Edit `.env`:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=fitness_tracker
PORT=3000
```

### 3. Initialize Database

Make sure MySQL is running, then:

```bash
npm run db:init
```

This will:
- Create the `fitness_tracker` database if it doesn't exist
- Create the required tables (users, workout_meal_plans, progress_entries)
- Insert a sample user

### 4. Start the Server

Development mode (with hot reload):
```bash
npm run dev
```

Production mode:
```bash
npm run build
npm start
```

## API Endpoints

### Health Check
- `GET /api/health` - Server health status

### Users
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID (includes BMI and target calories)
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Workouts
- `GET /api/workouts/:userId` - Get weekly workout plan
- `PUT /api/workouts/:userId/exercise/:exerciseId` - Toggle exercise completion
- `POST /api/workouts/:userId/regenerate` - Regenerate workout plan

### Meals
- `GET /api/meals/:userId` - Get daily meal plan
- `GET /api/meals/:userId/week` - Get weekly meal plans
- `PUT /api/meals/:userId/meal/:mealId` - Toggle meal consumed status

### Progress
- `GET /api/progress/:userId` - Get progress history
- `GET /api/progress/:userId/stats` - Get progress statistics
- `POST /api/progress/:userId` - Add progress entry

## Database Schema

### Users Table
| Column     | Type         | Description              |
|------------|--------------|--------------------------|
| id         | INT          | Primary key (auto-inc)   |
| name       | VARCHAR(100) | User name                |
| email      | VARCHAR(255) | Email (unique)           |
| age        | INT          | User age                 |
| gender     | ENUM         | male/female/other        |
| height     | DECIMAL(5,2) | Height in cm             |
| weight     | DECIMAL(5,2) | Weight in kg             |
| goal       | ENUM         | weight-loss/muscle-gain/maintenance |
| created_at | TIMESTAMP    | Creation timestamp       |

### WorkoutMealPlans Table
| Column           | Type      | Description                    |
|------------------|-----------|--------------------------------|
| id               | INT       | Primary key                    |
| user_id          | INT       | Foreign key to users           |
| day              | ENUM      | Day of week                    |
| exercises        | JSON      | Array of exercise objects      |
| meals            | JSON      | Array of meal objects          |
| completed_status | JSON      | Tracking completed items       |
| week_start_date  | DATE      | Start of the week              |

### Progress Entries Table
| Column            | Type         | Description              |
|-------------------|--------------|--------------------------|
| id                | INT          | Primary key              |
| user_id           | INT          | Foreign key to users     |
| date              | DATE         | Entry date               |
| weight            | DECIMAL(5,2) | Weight on that day       |
| calories_consumed | INT          | Calories eaten           |
| calories_target   | INT          | Target calories          |
| workouts_completed| INT          | Workouts done            |
| workouts_planned  | INT          | Workouts planned         |

## Project Structure

```
server/
├── src/
│   ├── config/
│   │   └── database.ts       # MySQL connection pool
│   ├── middleware/
│   │   └── error.middleware.ts
│   ├── models/
│   │   ├── index.ts
│   │   ├── user.model.ts
│   │   ├── workout-meal.model.ts
│   │   └── progress.model.ts
│   ├── routes/
│   │   ├── index.ts
│   │   ├── users.routes.ts
│   │   ├── workouts.routes.ts
│   │   ├── meals.routes.ts
│   │   └── progress.routes.ts
│   ├── scripts/
│   │   └── init-db.ts        # Database initialization
│   ├── services/
│   │   ├── workout.service.ts
│   │   └── meal.service.ts
│   ├── utils/
│   │   └── calculations.ts
│   ├── validation/
│   │   └── schemas.ts        # Zod validation schemas
│   └── index.ts              # Express app entry point
├── package.json
├── tsconfig.json
├── .env
└── .env.example
```
