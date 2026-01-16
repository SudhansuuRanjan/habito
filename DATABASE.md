# Database Setup - Drizzle ORM with SQLite

This project uses Drizzle ORM with SQLite for data persistence, including user authentication, habits tracking, and daily progress monitoring.

## Database Schema

### Tables

1. **users** - User authentication and profiles
   - id (UUID, primary key)
   - email (unique)
   - password (hashed with bcrypt)
   - name
   - createdAt, updatedAt

2. **sessions** - User session management
   - id (UUID, primary key)
   - userId (foreign key to users)
   - token (unique session token)
   - expiresAt (session expiry timestamp)
   - createdAt

3. **habits** - User habits
   - id (UUID, primary key)
   - userId (foreign key to users)
   - name
   - description
   - color
   - category
   - frequency (daily, weekly, monthly)
   - targetDays (JSON array for weekly habits)
   - isActive (boolean)
   - createdAt, updatedAt

4. **habit_entries** - Daily habit completions
   - id (UUID, primary key)
   - habitId (foreign key to habits)
   - userId (foreign key to users)
   - date (YYYY-MM-DD format)
   - completed (boolean)
   - notes
   - completedAt
   - createdAt
   - Unique constraint on (habitId, date)

5. **daily_progress** - Daily progress summary
   - id (UUID, primary key)
   - userId (foreign key to users)
   - date (YYYY-MM-DD format)
   - totalHabits
   - completedHabits
   - completionRate (percentage)
   - streakDays
   - notes
   - createdAt, updatedAt

## Setup Instructions

1. Install dependencies:
```bash
npm install
```

2. Push the schema to create/update the database:
```bash
npm run db:push
```

3. (Optional) View and manage the database:
```bash
npm run db:studio
```

## Database Commands

- `npm run db:generate` - Generate migrations from schema changes
- `npm run db:migrate` - Apply migrations to database
- `npm run db:push` - Push schema changes directly to database (development)
- `npm run db:studio` - Open Drizzle Studio to view/edit data

## Authentication Flow

1. User registers with email/password
2. Password is hashed using bcrypt
3. Session token is generated and stored
4. Token is sent to client and stored in localStorage
5. Token is validated on each authenticated request
6. Sessions expire after 30 days

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/validate` - Validate session
- `PATCH /api/auth/user` - Update user profile

### Habits
- `GET /api/habits` - Get all user habits
- `POST /api/habits` - Create new habit
- `GET /api/habits/[id]` - Get habit by ID
- `PATCH /api/habits/[id]` - Update habit
- `DELETE /api/habits/[id]` - Delete habit

### Entries
- `GET /api/entries?date=YYYY-MM-DD` - Get entries for date
- `POST /api/entries` - Toggle habit completion

### Progress
- `GET /api/progress?date=YYYY-MM-DD` - Get daily progress
- `GET /api/progress?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` - Get progress history
- `POST /api/progress` - Update daily progress

## Features

- ✅ User authentication with bcrypt password hashing
- ✅ Session-based authentication with expiry
- ✅ User-specific data isolation
- ✅ Habit tracking with multiple frequencies
- ✅ Daily progress tracking and statistics
- ✅ Streak calculation
- ✅ SQLite database for easy deployment
- ✅ Type-safe database queries with Drizzle ORM
- ✅ Automatic timestamp management
- ✅ Cascade deletion for related data

## Migration from localStorage/Prisma

The project previously used localStorage and Prisma. The new Drizzle implementation:
- Provides server-side persistence
- Adds user authentication
- Improves data integrity with foreign keys
- Enables multi-user support
- Better performance and scalability

## Environment Variables

No environment variables are required for development. The SQLite database file is created automatically at `./sqlite.db`.

For production, consider:
- Moving to PostgreSQL or another production database
- Setting up proper environment-based database URLs
- Implementing proper session management (Redis, etc.)
