import { eq, and, desc, sql } from "drizzle-orm"
import { db, habits, habitEntries, dailyProgress } from "./db"
import type { Habit, HabitEntry } from "./types"
import type { DailyProgress, Habit as DbHabit, HabitEntry as DbHabitEntry } from "./db"

// Type converters
function dbHabitToHabit(dbHabit: DbHabit): Habit {
  return {
    ...dbHabit,
    targetDays: dbHabit.targetDays ? JSON.parse(dbHabit.targetDays) : undefined,
  }
}

function dbHabitEntryToHabitEntry(dbEntry: DbHabitEntry): HabitEntry {
  return {
    ...dbEntry,
  }
}

// Habit CRUD operations
export async function getHabits(userId: string): Promise<Habit[]> {
  try {
    const dbHabits = await db.query.habits.findMany({
      where: eq(habits.userId, userId),
      orderBy: [desc(habits.createdAt)],
    })
    return dbHabits.map(dbHabitToHabit)
  } catch (error) {
    console.error("Error getting habits:", error)
    return []
  }
}

export async function getHabitById(habitId: string, userId: string): Promise<Habit | null> {
  try {
    const habit = await db.query.habits.findFirst({
      where: and(eq(habits.id, habitId), eq(habits.userId, userId)),
    })
    return habit ? dbHabitToHabit(habit) : null
  } catch (error) {
    console.error("Error getting habit:", error)
    return null
  }
}

export async function createHabit(
  userId: string,
  data: {
    name: string
    description?: string
    color: string
    category?: string
    frequency?: string
    targetDays?: number[]
    isActive?: boolean
  }
): Promise<Habit | null> {
  try {
    const [habit] = await db
      .insert(habits)
      .values({
        userId,
        name: data.name,
        description: data.description,
        color: data.color,
        category: data.category,
        frequency: data.frequency || "daily",
        targetDays: data.targetDays ? JSON.stringify(data.targetDays) : null,
        isActive: data.isActive ?? true,
      })
      .returning()

    return dbHabitToHabit(habit)
  } catch (error) {
    console.error("Error creating habit:", error)
    return null
  }
}

export async function updateHabit(
  habitId: string,
  userId: string,
  data: {
    name?: string
    description?: string
    color?: string
    category?: string
    frequency?: string
    targetDays?: number[]
    isActive?: boolean
  }
): Promise<Habit | null> {
  try {
    const updateData: any = { ...data }
    if (data.targetDays) {
      updateData.targetDays = JSON.stringify(data.targetDays)
    }

    const [habit] = await db
      .update(habits)
      .set(updateData)
      .where(and(eq(habits.id, habitId), eq(habits.userId, userId)))
      .returning()

    return habit ? dbHabitToHabit(habit) : null
  } catch (error) {
    console.error("Error updating habit:", error)
    return null
  }
}

export async function deleteHabit(habitId: string, userId: string): Promise<boolean> {
  try {
    await db.delete(habits).where(and(eq(habits.id, habitId), eq(habits.userId, userId)))
    return true
  } catch (error) {
    console.error("Error deleting habit:", error)
    return false
  }
}

// Habit Entry operations
export async function getEntries(userId: string): Promise<HabitEntry[]> {
  try {
    return await db.query.habitEntries.findMany({
      where: eq(habitEntries.userId, userId),
      orderBy: [desc(habitEntries.date)],
    })
  } catch (error) {
    console.error("Error getting entries:", error)
    return []
  }
}

export async function getEntriesForHabit(habitId: string, userId: string): Promise<HabitEntry[]> {
  try {
    return await db.query.habitEntries.findMany({
      where: and(eq(habitEntries.habitId, habitId), eq(habitEntries.userId, userId)),
      orderBy: [desc(habitEntries.date)],
    })
  } catch (error) {
    console.error("Error getting habit entries:", error)
    return []
  }
}

export async function getEntriesForDate(date: string, userId: string): Promise<HabitEntry[]> {
  try {
    return await db.query.habitEntries.findMany({
      where: and(eq(habitEntries.date, date), eq(habitEntries.userId, userId)),
    })
  } catch (error) {
    console.error("Error getting date entries:", error)
    return []
  }
}

export async function toggleHabitCompletion(
  habitId: string,
  userId: string,
  date: string
): Promise<HabitEntry | null> {
  try {
    // Find existing entry
    const existingEntry = await db.query.habitEntries.findFirst({
      where: and(
        eq(habitEntries.habitId, habitId),
        eq(habitEntries.userId, userId),
        eq(habitEntries.date, date)
      ),
    })

    if (existingEntry) {
      // Toggle existing entry
      const [updated] = await db
        .update(habitEntries)
        .set({
          completed: !existingEntry.completed,
          completedAt: !existingEntry.completed ? new Date() : null,
        })
        .where(eq(habitEntries.id, existingEntry.id))
        .returning()

      return updated
    } else {
      // Create new completed entry
      const [newEntry] = await db
        .insert(habitEntries)
        .values({
          habitId,
          userId,
          date,
          completed: true,
          completedAt: new Date(),
        })
        .returning()

      return newEntry
    }
  } catch (error) {
    console.error("Error toggling habit completion:", error)
    return null
  }
}

export async function updateEntry(
  entryId: string,
  userId: string,
  data: {
    completed?: boolean
    notes?: string
    completedAt?: Date | null
  }
): Promise<HabitEntry | null> {
  try {
    const [entry] = await db
      .update(habitEntries)
      .set(data)
      .where(and(eq(habitEntries.id, entryId), eq(habitEntries.userId, userId)))
      .returning()

    return entry || null
  } catch (error) {
    console.error("Error updating entry:", error)
    return null
  }
}

// Combined operations
export async function getHabitsWithEntries(
  userId: string,
  date?: string
): Promise<(Habit & { entries: HabitEntry[] })[]> {
  try {
    const userHabits = await getHabits(userId)
    const allEntries = date ? await getEntriesForDate(date, userId) : await getEntries(userId)

    return userHabits.map((habit) => ({
      ...habit,
      entries: allEntries.filter((e) => e.habitId === habit.id),
    }))
  } catch (error) {
    console.error("Error getting habits with entries:", error)
    return []
  }
}

export async function getHabitWithEntries(
  habitId: string,
  userId: string
): Promise<(Habit & { entries: HabitEntry[] }) | null> {
  try {
    const habit = await getHabitById(habitId, userId)
    if (!habit) return null

    const entries = await getEntriesForHabit(habitId, userId)
    return {
      ...habit,
      entries,
    }
  } catch (error) {
    console.error("Error getting habit with entries:", error)
    return null
  }
}

// Daily Progress operations
export async function getDailyProgress(userId: string, date: string): Promise<DailyProgress | null> {
  try {
    const progress = await db.query.dailyProgress.findFirst({
      where: and(eq(dailyProgress.userId, userId), eq(dailyProgress.date, date)),
    })
    return progress || null
  } catch (error) {
    console.error("Error getting daily progress:", error)
    return null
  }
}

export async function updateDailyProgress(
  userId: string,
  date: string
): Promise<DailyProgress | null> {
  try {
    // Get all habits and entries for the date
    const userHabits = await getHabits(userId)
    const activeHabits = userHabits.filter((h) => h.isActive)
    const dateEntries = await getEntriesForDate(date, userId)
    const completedCount = dateEntries.filter((e) => e.completed).length

    const totalHabits = activeHabits.length
    const completionRate = totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0

    // Calculate streak
    const streak = await calculateStreak(userId, date)

    // Check if progress exists
    const existingProgress = await getDailyProgress(userId, date)

    if (existingProgress) {
      // Update existing progress
      const [updated] = await db
        .update(dailyProgress)
        .set({
          totalHabits,
          completedHabits: completedCount,
          completionRate,
          streakDays: streak,
        })
        .where(eq(dailyProgress.id, existingProgress.id))
        .returning()

      return updated
    } else {
      // Create new progress
      const [newProgress] = await db
        .insert(dailyProgress)
        .values({
          userId,
          date,
          totalHabits,
          completedHabits: completedCount,
          completionRate,
          streakDays: streak,
        })
        .returning()

      return newProgress
    }
  } catch (error) {
    console.error("Error updating daily progress:", error)
    return null
  }
}

export async function getProgressHistory(
  userId: string,
  startDate: string,
  endDate: string
): Promise<DailyProgress[]> {
  try {
    return await db.query.dailyProgress.findMany({
      where: and(
        eq(dailyProgress.userId, userId),
        sql`${dailyProgress.date} >= ${startDate}`,
        sql`${dailyProgress.date} <= ${endDate}`
      ),
      orderBy: [desc(dailyProgress.date)],
    })
  } catch (error) {
    console.error("Error getting progress history:", error)
    return []
  }
}

// Calculate current streak
async function calculateStreak(userId: string, currentDate: string): Promise<number> {
  try {
    let streak = 0
    const date = new Date(currentDate)

    while (true) {
      const dateStr = formatDate(date)
      const progress = await getDailyProgress(userId, dateStr)

      if (progress && progress.completionRate === 100) {
        streak++
        date.setDate(date.getDate() - 1)
      } else {
        break
      }
    }

    return streak
  } catch (error) {
    console.error("Error calculating streak:", error)
    return 0
  }
}

// Utility functions
export function formatDate(date: Date): string {
  return date.toISOString().split("T")[0]
}

export function getTodayString(): string {
  return formatDate(new Date())
}

export function generateId(): string {
  return crypto.randomUUID()
}
