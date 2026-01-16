// Common types used by components (matches localStorage format for backward compatibility)
export interface Habit {
  id: string
  name: string
  description?: string | null
  color: string
  category?: string | null
  frequency: string
  targetDays?: number[]
  isActive: boolean
  createdAt: Date
  updatedAt?: Date
}

export interface HabitEntry {
  id: string
  habitId: string
  date: string
  completed: boolean
  notes?: string | null
  completedAt?: Date | null
  createdAt?: Date
}

export interface HabitStats {
  habitId: string
  currentStreak: number
  longestStreak: number
  totalCompletions: number
  completionRate: number // percentage
  weeklyStats: { week: string; completions: number }[]
  monthlyStats: { month: string; completions: number }[]
}
