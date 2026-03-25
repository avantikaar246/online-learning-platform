/**
 * User routes
 * Handles user-specific data like enrolled courses
 */
import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, enrollmentsTable, coursesTable } from "@workspace/db";

const router: IRouter = Router();

/** Helper to get authenticated user ID from session or Bearer token */
function getUserId(req: any): number | null {
  const sessionUserId = req.session?.userId;
  if (sessionUserId) return sessionUserId;

  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    try {
      const token = authHeader.slice(7);
      const decoded = Buffer.from(token, "base64").toString("utf-8");
      const id = parseInt(decoded.split(":")[0], 10);
      return isNaN(id) ? null : id;
    } catch {
      return null;
    }
  }
  return null;
}

/** Parse tags from JSON string */
function parseTags(tagsStr: string): string[] {
  try {
    return JSON.parse(tagsStr);
  } catch {
    return [];
  }
}

/**
 * GET /api/user/enrollments
 * Get all courses the current user is enrolled in with progress
 */
router.get("/enrollments", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "unauthorized", message: "Not authenticated" });
      return;
    }

    // Join enrollments with course data
    const enrollments = await db
      .select({
        enrollmentId: enrollmentsTable.id,
        progress: enrollmentsTable.progress,
        enrolledAt: enrollmentsTable.enrolledAt,
        completedAt: enrollmentsTable.completedAt,
        courseId: coursesTable.id,
        title: coursesTable.title,
        description: coursesTable.description,
        instructor: coursesTable.instructor,
        thumbnail: coursesTable.thumbnail,
        category: coursesTable.category,
        level: coursesTable.level,
        duration: coursesTable.duration,
        lessons: coursesTable.lessons,
        rating: coursesTable.rating,
        enrolledCount: coursesTable.enrolledCount,
        youtubeId: coursesTable.youtubeId,
        tags: coursesTable.tags,
      })
      .from(enrollmentsTable)
      .leftJoin(coursesTable, eq(enrollmentsTable.courseId, coursesTable.id))
      .where(eq(enrollmentsTable.userId, userId));

    res.json(enrollments.map(e => ({
      progress: e.progress,
      enrolledAt: e.enrolledAt?.toISOString(),
      completedAt: e.completedAt?.toISOString() ?? null,
      course: {
        id: e.courseId,
        title: e.title,
        description: e.description,
        instructor: e.instructor,
        thumbnail: e.thumbnail,
        category: e.category,
        level: e.level,
        duration: e.duration,
        lessons: e.lessons,
        rating: e.rating,
        enrolledCount: e.enrolledCount,
        youtubeId: e.youtubeId,
        tags: parseTags(e.tags ?? "[]"),
      },
    })));
  } catch (err) {
    req.log.error({ err }, "Get enrollments error");
    res.status(500).json({ error: "server_error", message: "Failed to get enrollments" });
  }
});

export default router;
