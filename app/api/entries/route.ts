import { NextRequest, NextResponse } from "next/server"
import { validateSession } from "@/lib/auth"
import { getEntriesForDate, toggleHabitCompletion, updateDailyProgress } from "@/lib/drizzle-storage"

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.replace("Bearer ", "")

    if (!token) {
      return NextResponse.json({ error: "No token provided" }, { status: 401 })
    }

    const sessionResult = await validateSession(token)
    if (!sessionResult) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 })
    }

    const url = new URL(request.url)
    const date = url.searchParams.get("date")

    if (!date) {
      return NextResponse.json({ error: "Date parameter required" }, { status: 400 })
    }

    const entries = await getEntriesForDate(date, sessionResult.user.id)
    return NextResponse.json(entries)
  } catch (error) {
    console.error("Get entries API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.replace("Bearer ", "")

    if (!token) {
      return NextResponse.json({ error: "No token provided" }, { status: 401 })
    }

    const sessionResult = await validateSession(token)
    if (!sessionResult) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 })
    }

    const { habitId, date } = await request.json()

    if (!habitId || !date) {
      return NextResponse.json({ error: "habitId and date are required" }, { status: 400 })
    }

    const entry = await toggleHabitCompletion(habitId, sessionResult.user.id, date)

    if (!entry) {
      return NextResponse.json({ error: "Failed to toggle habit completion" }, { status: 500 })
    }

    // Update daily progress
    await updateDailyProgress(sessionResult.user.id, date)

    return NextResponse.json(entry)
  } catch (error) {
    console.error("Toggle habit API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
