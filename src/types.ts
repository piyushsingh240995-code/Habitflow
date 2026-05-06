export enum FitnessLevel {
  Beginner = 'Beginner',
  Intermediate = 'Intermediate',
  Advanced = 'Advanced'
}

export enum HabitCategory {
  Fitness = 'fitness',
  Productivity = 'productivity',
  Discipline = 'discipline'
}

export enum Frequency {
  Daily = 'daily',
  Weekly = 'weekly',
  Custom = 'custom'
}

export enum TaskPriority {
  Low = 'low',
  Medium = 'medium',
  High = 'high'
}

export enum TaskStatus {
  Pending = 'pending',
  Completed = 'completed'
}

export interface UserProfile {
  id: string;
  displayName: string;
  fitnessLevel: FitnessLevel;
  goals: string[];
  theme: 'light' | 'dark';
  timezone: string;
  language: 'Hinglish' | 'English' | 'Hindi';
}

export interface Habit {
  id: string;
  name: string;
  frequency: Frequency;
  category: HabitCategory;
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: string | null;
  createdAt: string;
}

export interface Exercise {
  name: string;
  duration?: number;
  reps?: number;
  sets?: number;
  difficulty: FitnessLevel;
}

export interface Workout {
  id: string;
  name: string;
  type: 'Home' | 'Gym';
  exercises: Exercise[];
  createdAt: string;
}

export interface TrainingSession {
  id: string;
  technique: string;
  level: FitnessLevel;
  duration: number; // in minutes
  date: string;
}

export interface Reminder {
  id: string;
  title: string;
  type: 'habit' | 'task' | 'workout';
  recurrence: Frequency;
  time: string; // HH:mm
  enabled: boolean;
  createdAt: string;
}
