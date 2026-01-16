import { NextRequest, NextResponse } from "next/server"
import { validateSession } from "@/lib/auth"
import { getHabits, createHabit, getHabitsWithEntries } from "@/lib/drizzle-storage"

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
    const withEntries = url.searchParams.get("withEntries") === "true"

    if (withEntries) {
      const habits = await getHabitsWithEntries(sessionResult.user.id, date || undefined)
      return NextResponse.json(habits)
    }

    const habits = await getHabits(sessionResult.user.id)
    return NextResponse.json(habits)
  } catch (error) {
    console.error("Get habits API error:", error)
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

    const data = await request.json()
    const habit = await createHabit(sessionResult.user.id, data)

    if (!habit) {
      return NextResponse.json({ error: "Failed to create habit" }, { status: 500 })
    }

    return NextResponse.json(habit)
  } catch (error) {
    console.error("Create habit API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
