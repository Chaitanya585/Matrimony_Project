import { z } from 'zod';

export const FitnessGoalSchema = z.enum(['weight-loss', 'muscle-gain', 'maintenance']);
export const GenderSchema = z.enum(['male', 'female', 'other']);

export const CreateUserSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email format').optional(),
  age: z.number().int().min(13, 'Age must be at least 13').max(120, 'Invalid age'),
  gender: GenderSchema,
  height: z.number().positive('Height must be positive').max(300, 'Invalid height'),
  weight: z.number().positive('Weight must be positive').max(500, 'Invalid weight'),
  goal: FitnessGoalSchema,
  avatar_url: z.string().url().optional()
});

export const UpdateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  age: z.number().int().min(13).max(120).optional(),
  gender: GenderSchema.optional(),
  height: z.number().positive().max(300).optional(),
  weight: z.number().positive().max(500).optional(),
  goal: FitnessGoalSchema.optional(),
  avatar_url: z.string().url().optional()
});

export const UpdateCompletionSchema = z.object({
  exerciseId: z.string().optional(),
  mealId: z.string().optional(),
  completed: z.boolean()
});

export const ProgressEntrySchema = z.object({
  date: z.string().or(z.date()),
  weight: z.number().positive(),
  caloriesConsumed: z.number().min(0),
  caloriesTarget: z.number().positive(),
  workoutsCompleted: z.number().min(0),
  workoutsPlanned: z.number().min(0)
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;
export type UpdateUserInput = z.infer<typeof UpdateUserSchema>;
export type UpdateCompletionInput = z.infer<typeof UpdateCompletionSchema>;
export type ProgressEntryInput = z.infer<typeof ProgressEntrySchema>;
