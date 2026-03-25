/**
 * Leaderboard routes
 * Returns ranked user standings sorted by points
 */
import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

const router: IRouter = Router();

/** Badge system - awards based on achievements */
function getBadges(user: { points: number; streak: number; coursesCompleted: number }): string[] {
  const badges: string[] = [];

  if (user.points >= 1000) badges.push("🏆 Champion");
  if (user.points >= 500) badges.push("⭐ Rising Star");
  if (user.streak >= 7) badges.push("🔥 Week Streak");
  if (user.streak >= 30) badges.push("💎 Month Streak");
  if (user.coursesCompleted >= 5) badges.push("🎓 Scholar");
  if (user.coursesCompleted >= 1) badges.push("📚 Learner");
  if (user.points === 0) badges.push("🌱 Newcomer");

  return badges;
}

/**
 * GET /api/leaderboard
 * Get all users ranked by points descending
 */
router.get("/", async (req, res) => {
  try {
    const users = await db.select().from(usersTable).orderBy(desc(usersTable.points));

    const leaderboard = users.map((user, index) => ({
      rank: index + 1,
      userId: user.id,
      name: user.name,
      avatar: user.avatar,
      points: user.points,
      streak: user.streak,
      coursesCompleted: user.coursesCompleted,
      badges: getBadges(user),
    }));

    res.json(leaderboard);
  } catch (err) {
    req.log.error({ err }, "Get leaderboard error");
    res.status(500).json({ error: "server_error", message: "Failed to get leaderboard" });
  }
});

export default router;
