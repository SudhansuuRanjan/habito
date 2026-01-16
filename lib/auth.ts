import { eq } from "drizzle-orm"
import bcrypt from "bcryptjs"
import { db, users, sessions, User, Session } from "./db"

const SALT_ROUNDS = 10
const SESSION_EXPIRY_DAYS = 30

// Generate a random session token
function generateToken(): string {
  return crypto.randomUUID() + "-" + Date.now().toString(36) + Math.random().toString(36).substring(2)
}

// Hash password
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

// Verify password
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

// Register a new user
export async function registerUser(email: string, password: string, name?: string): Promise<{ user: User; session: Session } | { error: string }> {
  try {
    // Check if user already exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, email),
    })

    if (existingUser) {
      return { error: "User already exists" }
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user
    const [newUser] = await db
      .insert(users)
      .values({
        email,
        password: passwordHash,
        name,
      })
      .returning()

    // Create session
    const session = await createSession(newUser.id)

    return { user: newUser, session }
  } catch (error) {
    console.error("Registration error:", error)
    return { error: "Failed to register user" }
  }
}

// Login user
export async function loginUser(email: string, password: string): Promise<{ user: User; session: Session } | { error: string }> {
  try {
    // Find user
    const user = await db.query.users.findFirst({
      where: eq(users.email, email),
    })

    if (!user) {
      return { error: "Invalid credentials" }
    }

    // Verify password
    const isValid = await verifyPassword(password, user.password)
    if (!isValid) {
      return { error: "Invalid credentials" }
    }

    // Create session
    const session = await createSession(user.id)

    return { user, session }
  } catch (error) {
    console.error("Login error:", error)
    return { error: "Failed to login" }
  }
}

// Create a session for a user
export async function createSession(userId: string): Promise<Session> {
  const token = generateToken()
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + SESSION_EXPIRY_DAYS)

  const [session] = await db
    .insert(sessions)
    .values({
      userId,
      token,
      expiresAt,
    })
    .returning()

  return session
}

// Validate session token
export async function validateSession(token: string): Promise<{ user: User; session: Session } | null> {
  try {
    const session = await db.query.sessions.findFirst({
      where: eq(sessions.token, token),
      with: {
        user: true,
      },
    })

    if (!session) {
      return null
    }

    // Check if session is expired
    if (new Date() > session.expiresAt) {
      await deleteSession(token)
      return null
    }

    return { user: session.user, session }
  } catch (error) {
    console.error("Session validation error:", error)
    return null
  }
}

// Delete session (logout)
export async function deleteSession(token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.token, token))
}

// Delete all sessions for a user (logout from all devices)
export async function deleteAllUserSessions(userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId))
}

// Get user by ID
export async function getUserById(userId: string): Promise<User | null> {
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
    })
    return user || null
  } catch (error) {
    console.error("Get user error:", error)
    return null
  }
}

// Update user
export async function updateUser(userId: string, data: { name?: string; email?: string }): Promise<User | null> {
  try {
    const [updatedUser] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, userId))
      .returning()

    return updatedUser || null
  } catch (error) {
    console.error("Update user error:", error)
    return null
  }
}

// Change password
export async function changePassword(userId: string, oldPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getUserById(userId)
    if (!user) {
      return { success: false, error: "User not found" }
    }

    // Verify old password
    const isValid = await verifyPassword(oldPassword, user.password)
    if (!isValid) {
      return { success: false, error: "Invalid password" }
    }

    // Hash new password
    const passwordHash = await hashPassword(newPassword)

    // Update password
    await db
      .update(users)
      .set({ password: passwordHash })
      .where(eq(users.id, userId))

    return { success: true }
  } catch (error) {
    console.error("Change password error:", error)
    return { success: false, error: "Failed to change password" }
  }
}
