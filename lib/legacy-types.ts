// Legacy types for localStorage-based storage (backward compatibility)
export interface LegacyHabit {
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

export interface LegacyHabitEntry {
  id: string
  habitId: string
  date: string
  completed: boolean
  notes?: string | null
  completedAt?: Date | null
  createdAt?: Date
}
