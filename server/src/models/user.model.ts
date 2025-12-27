export type FitnessGoal = 'weight-loss' | 'muscle-gain' | 'maintenance';
export type Gender = 'male' | 'female' | 'other';

export interface User {
  id: number;
  name: string;
  email: string;
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  goal: FitnessGoal;
  avatar_url?: string;
  created_at: Date;
}

export interface CreateUserDTO {
  name: string;
  email: string;
  age: number;
  gender: Gender;
  height: number;
  weight: number;
  goal: FitnessGoal;
  avatar_url?: string;
}

export interface UpdateUserDTO {
  name?: string;
  email?: string;
  age?: number;
  gender?: Gender;
  height?: number;
  weight?: number;
  goal?: FitnessGoal;
  avatar_url?: string;
}
