// Enums matching database
export type MoodType = 'happy' | 'sad' | 'energetic' | 'calm' | 'anxious' | 'grateful' | 'frustrated' | 'motivated' | 'tired' | 'peaceful';
export type TaskType = 'goal' | 'habit' | 'mood';
export type TaskCategory = 'career' | 'wealth' | 'health' | 'personal';
export type ExpenseCategory = 'food' | 'travel' | 'studies' | 'entertainment' | 'shopping' | 'health' | 'utilities' | 'other';
export type ChallengeDuration = '3_days' | '7_days' | '21_days' | '30_days' | 'mood';
export type ChallengeStatus = 'active' | 'completed' | 'failed';

export interface Profile {
  id: string;
  username: string;
  email: string;
  avatar_url?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  bio?: string | null;
  secret_key?: string | null;
  sound_enabled: boolean;
  dark_mode: boolean;
  notifications_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  name: string;
  reason: string;
  penalty?: string;
  task_type: TaskType;
  category: TaskCategory;
  start_date: string;
  end_date?: string;
  is_active: boolean;
  streak_count: number;
  best_streak: number;
  last_completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface TaskCompletion {
  id: string;
  task_id: string;
  user_id: string;
  completed_date: string;
  remarks: string;
  image_url?: string;
  created_at: string;
}

export interface Todo {
  id: string;
  user_id: string;
  text: string;
  due_date: string;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  user_id: string;
  amount: number;
  category: ExpenseCategory;
  description?: string;
  expense_date: string;
  created_at: string;
  updated_at: string;
}

export interface Challenge {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  duration: ChallengeDuration;
  status: ChallengeStatus;
  start_date: string;
  end_date: string;
  progress: number;
  created_at: string;
  updated_at: string;
}

export interface DiaryEntry {
  id: string;
  user_id: string;
  subject: string;
  content: string;
  emoji?: string;
  entry_date: string;
  created_at: string;
  updated_at: string;
  images?: DiaryImage[];
}

export interface DiaryImage {
  id: string;
  entry_id: string;
  image_url: string;
  created_at: string;
}

export interface Mood {
  id: string;
  user_id: string;
  mood: MoodType;
  mood_date: string;
  created_at: string;
}

export interface Session {
  id: string;
  user_id: string;
  device_name?: string;
  ip_address?: string;
  is_active: boolean;
  last_activity: string;
  created_at: string;
}

export interface ProofImage {
  id: string;
  user_id: string;
  image_url: string;
  caption?: string;
  likes: number;
  category?: string;
  created_at: string;
}

// Mood emoji mapping
export const moodEmojis: Record<MoodType, { emoji: string; label: string; color: string }> = {
  happy: { emoji: '😊', label: 'Happy', color: 'text-yellow-500' },
  sad: { emoji: '😢', label: 'Sad', color: 'text-blue-400' },
  energetic: { emoji: '⚡', label: 'Energetic', color: 'text-orange-500' },
  calm: { emoji: '😌', label: 'Calm', color: 'text-green-500' },
  anxious: { emoji: '😰', label: 'Anxious', color: 'text-purple-500' },
  grateful: { emoji: '🙏', label: 'Grateful', color: 'text-pink-500' },
  frustrated: { emoji: '😤', label: 'Frustrated', color: 'text-red-500' },
  motivated: { emoji: '🔥', label: 'Motivated', color: 'text-orange-600' },
  tired: { emoji: '😴', label: 'Tired', color: 'text-gray-500' },
  peaceful: { emoji: '☮️', label: 'Peaceful', color: 'text-teal-500' },
};

// Category colors
export const categoryColors: Record<TaskCategory, string> = {
  career: 'bg-blue-500',
  wealth: 'bg-green-500',
  health: 'bg-red-500',
  personal: 'bg-purple-500',
};

export const expenseCategoryColors: Record<ExpenseCategory, string> = {
  food: 'bg-orange-500',
  travel: 'bg-blue-500',
  studies: 'bg-purple-500',
  entertainment: 'bg-pink-500',
  shopping: 'bg-yellow-500',
  health: 'bg-red-500',
  utilities: 'bg-gray-500',
  other: 'bg-slate-500',
};
