import { NextRequest, NextResponse } from "next/server"
import { validateSession } from "@/lib/auth"
import { getDailyProgress, getProgressHistory, updateDailyProgress } from "@/lib/drizzle-storage"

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
    const startDate = url.searchParams.get("startDate")
    const endDate = url.searchParams.get("endDate")

    if (startDate && endDate) {
      const history = await getProgressHistory(sessionResult.user.id, startDate, endDate)
      return NextResponse.json(history)
    }

    if (date) {
      const progress = await getDailyProgress(sessionResult.user.id, date)
      return NextResponse.json(progress || null)
    }

    return NextResponse.json({ error: "date or startDate/endDate parameters required" }, { status: 400 })
  } catch (error) {
    console.error("Get progress API error:", error)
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

    const { date } = await request.json()

    if (!date) {
      return NextResponse.json({ error: "date is required" }, { status: 400 })
    }

    const progress = await updateDailyProgress(sessionResult.user.id, date)

    if (!progress) {
      return NextResponse.json({ error: "Failed to update daily progress" }, { status: 500 })
    }

    return NextResponse.json(progress)
  } catch (error) {
    console.error("Update progress API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
