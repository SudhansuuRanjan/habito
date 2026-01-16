import { NextRequest, NextResponse } from "next/server"
import { validateSession } from "@/lib/auth"
import { getHabitById, updateHabit, deleteHabit } from "@/lib/drizzle-storage"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const habit = await getHabitById(params.id, sessionResult.user.id)

    if (!habit) {
      return NextResponse.json({ error: "Habit not found" }, { status: 404 })
    }

    return NextResponse.json(habit)
  } catch (error) {
    console.error("Get habit API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
    const habit = await updateHabit(params.id, sessionResult.user.id, data)

    if (!habit) {
      return NextResponse.json({ error: "Failed to update habit" }, { status: 500 })
    }

    return NextResponse.json(habit)
  } catch (error) {
    console.error("Update habit API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const success = await deleteHabit(params.id, sessionResult.user.id)

    if (!success) {
      return NextResponse.json({ error: "Failed to delete habit" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete habit API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
