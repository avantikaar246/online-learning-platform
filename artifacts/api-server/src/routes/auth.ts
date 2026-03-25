/**
 * Authentication routes
 * Handles user registration, login (with streak tracking), logout, and session retrieval.
 *
 * Streak logic on login:
 *   - If last login was today → streak unchanged
 *   - If last login was yesterday → streak + 1
 *   - If last login was 2+ days ago → streak resets to 1
 *   - First login ever → streak = 1
 */
import { Router, type IRouter } from "express";
import { createHash } from "crypto";
import { eq, desc } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

const router: IRouter = Router();

/** SHA-256 hash with a salt for password storage */
function hashPassword(password: string): string {
  return createHash("sha256")
    .update(password + (process.env.PASSWORD_SALT || "edusphere_salt_2025"))
    .digest("hex");
}

/** Generate a simple base64 auth token from user ID */
function generateToken(userId: number): string {
  return Buffer.from(`${userId}:${Date.now()}`).toString("base64");
}

/**
 * Calculate the new streak value based on last login timestamp.
 * Returns the new streak count.
 */
function calculateStreak(currentStreak: number, lastLoginAt: Date | null): number {
  if (!lastLoginAt) return 1; // First ever login

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lastDate = new Date(lastLoginAt.getFullYear(), lastLoginAt.getMonth(), lastLoginAt.getDate());
  const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return currentStreak;       // Already logged in today — no change
  if (diffDays === 1) return currentStreak + 1;   // Logged in yesterday — increment
  return 1;                                        // Missed days — reset streak to 1
}

/**
 * Build the user response object including computed rank
 */
async function buildUserResponse(user: typeof usersTable.$inferSelect) {
  const allUsers = await db.select({ id: usersTable.id, points: usersTable.points })
    .from(usersTable)
    .orderBy(desc(usersTable.points));
  const rank = allUsers.findIndex(u => u.id === user.id) + 1 || 1;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    points: user.points,
    rank,
    streak: user.streak,
    coursesCompleted: user.coursesCompleted,
    createdAt: user.createdAt.toISOString(),
  };
}

/**
 * POST /api/auth/register
 * Create a new user account. Awards initial 0 points and a streak of 1.
 */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: "validation_error", message: "Name, email, and password are required" });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "validation_error", message: "Password must be at least 6 characters" });
      return;
    }

    const existingUser = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (existingUser.length > 0) {
      res.status(409).json({ error: "conflict", message: "An account with this email already exists" });
      return;
    }

    const now = new Date();
    const [user] = await db.insert(usersTable).values({
      name,
      email,
      passwordHash: hashPassword(password),
      points: 0,
      streak: 1,
      coursesCompleted: 0,
      lastLoginAt: now,
    }).returning();

    (req as any).session.userId = user.id;
    const token = generateToken(user.id);

    res.status(201).json({
      user: await buildUserResponse(user),
      token,
    });
  } catch (err) {
    req.log.error({ err }, "Registration error");
    res.status(500).json({ error: "server_error", message: "Registration failed" });
  }
});

/**
 * POST /api/auth/login
 * Authenticate a user. Updates their streak based on last login date.
 * Awards +5 points for a daily login.
 */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "validation_error", message: "Email and password are required" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user || user.passwordHash !== hashPassword(password)) {
      res.status(401).json({ error: "unauthorized", message: "Invalid email or password" });
      return;
    }

    // Calculate new streak based on last login
    const now = new Date();
    const newStreak = calculateStreak(user.streak, user.lastLoginAt ?? null);
    const isFirstLoginToday = !user.lastLoginAt ||
      new Date(user.lastLoginAt).toDateString() !== now.toDateString();

    // Award daily login bonus if first login today
    const pointsBonus = isFirstLoginToday ? 5 : 0;

    // Update last login, streak, and points
    const [updatedUser] = await db.update(usersTable)
      .set({
        lastLoginAt: now,
        streak: newStreak,
        points: user.points + pointsBonus,
      })
      .where(eq(usersTable.id, user.id))
      .returning();

    (req as any).session.userId = updatedUser.id;
    const token = generateToken(updatedUser.id);

    res.json({
      user: await buildUserResponse(updatedUser),
      token,
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "server_error", message: "Login failed" });
  }
});

/**
 * POST /api/auth/logout
 * Destroys the session.
 */
router.post("/logout", (req, res) => {
  (req as any).session.destroy((err: unknown) => {
    if (err) req.log.error({ err }, "Session destroy error");
    res.json({ success: true, message: "Logged out successfully" });
  });
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 * Checks both session cookie and Authorization: Bearer token header.
 */
router.get("/me", async (req, res) => {
  try {
    let resolvedUserId = (req as any).session?.userId;

    // Fallback: check Bearer token if no session
    if (!resolvedUserId) {
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith("Bearer ")) {
        try {
          const token = authHeader.slice(7);
          const decoded = Buffer.from(token, "base64").toString("utf-8");
          resolvedUserId = parseInt(decoded.split(":")[0], 10);
        } catch {
          // Invalid token — ignore
        }
      }
    }

    if (!resolvedUserId) {
      res.status(401).json({ error: "unauthorized", message: "Not authenticated" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, resolvedUserId)).limit(1);
    if (!user) {
      res.status(401).json({ error: "unauthorized", message: "User not found" });
      return;
    }

    res.json(await buildUserResponse(user));
  } catch (err) {
    req.log.error({ err }, "Get current user error");
    res.status(500).json({ error: "server_error", message: "Failed to get user" });
  }
});

export default router;
