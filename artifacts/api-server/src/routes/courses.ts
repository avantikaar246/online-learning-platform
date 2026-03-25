/**
 * Courses routes
 * Handles course listing, detail view, enrollment, and progress tracking
 */
import { Router, type IRouter } from "express";
import { eq, like, and, desc } from "drizzle-orm";
import { db, coursesTable, enrollmentsTable, usersTable } from "@workspace/db";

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

/** Parse tags from JSON string stored in DB */
function parseTags(tagsStr: string): string[] {
  try {
    return JSON.parse(tagsStr);
  } catch {
    return [];
  }
}

/**
 * GET /api/courses
 * List all courses with optional filtering by category and search term
 */
router.get("/", async (req, res) => {
  try {
    const { category, search } = req.query;

    let query = db.select().from(coursesTable);

    const courses = await db.select().from(coursesTable).orderBy(desc(coursesTable.enrolledCount));

    // Apply filters in-memory for simplicity
    let filtered = courses;
    if (category && typeof category === "string" && category !== "All") {
      filtered = filtered.filter(c => c.category.toLowerCase() === category.toLowerCase());
    }
    if (search && typeof search === "string") {
      const s = search.toLowerCase();
      filtered = filtered.filter(c =>
        c.title.toLowerCase().includes(s) ||
        c.description.toLowerCase().includes(s) ||
        c.instructor.toLowerCase().includes(s)
      );
    }

    res.json(filtered.map(c => ({
      ...c,
      tags: parseTags(c.tags),
    })));
  } catch (err) {
    req.log.error({ err }, "Get courses error");
    res.status(500).json({ error: "server_error", message: "Failed to get courses" });
  }
});

/**
 * GET /api/courses/:id
 * Get full course details including syllabus and enrollment status
 */
router.get("/:id", async (req, res) => {
  try {
    const courseId = parseInt(req.params.id, 10);
    const userId = getUserId(req);

    const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, courseId)).limit(1);
    if (!course) {
      res.status(404).json({ error: "not_found", message: "Course not found" });
      return;
    }

    // Check enrollment status
    let isEnrolled = false;
    let progress = 0;
    if (userId) {
      const [enrollment] = await db.select().from(enrollmentsTable)
        .where(and(
          eq(enrollmentsTable.userId, userId),
          eq(enrollmentsTable.courseId, courseId)
        )).limit(1);
      if (enrollment) {
        isEnrolled = true;
        progress = enrollment.progress;
      }
    }

    // Build syllabus with sample lessons using YouTube video IDs
    const syllabus = [
      {
        title: "Introduction & Setup",
        lessons: [
          { id: 1, title: "Course Overview", duration: "5:30", youtubeId: course.youtubeId, completed: progress >= 10 },
          { id: 2, title: "Setting Up Your Environment", duration: "12:45", youtubeId: null, completed: progress >= 20 },
          { id: 3, title: "Core Concepts", duration: "18:20", youtubeId: null, completed: progress >= 30 },
        ]
      },
      {
        title: "Core Skills",
        lessons: [
          { id: 4, title: "Hands-on Practice", duration: "25:00", youtubeId: null, completed: progress >= 40 },
          { id: 5, title: "Building Projects", duration: "35:15", youtubeId: null, completed: progress >= 60 },
          { id: 6, title: "Advanced Techniques", duration: "28:40", youtubeId: null, completed: progress >= 70 },
        ]
      },
      {
        title: "Final Project",
        lessons: [
          { id: 7, title: "Project Planning", duration: "15:00", youtubeId: null, completed: progress >= 80 },
          { id: 8, title: "Implementation", duration: "45:00", youtubeId: null, completed: progress >= 90 },
          { id: 9, title: "Review & Next Steps", duration: "10:00", youtubeId: null, completed: progress >= 100 },
        ]
      }
    ];

    res.json({
      ...course,
      tags: parseTags(course.tags),
      isEnrolled,
      progress,
      syllabus,
    });
  } catch (err) {
    req.log.error({ err }, "Get course error");
    res.status(500).json({ error: "server_error", message: "Failed to get course" });
  }
});

/**
 * POST /api/courses/:id/enroll
 * Enroll the current user in a course
 */
router.post("/:id/enroll", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "unauthorized", message: "Please log in to enroll" });
      return;
    }

    const courseId = parseInt(req.params.id, 10);

    // Check course exists
    const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, courseId)).limit(1);
    if (!course) {
      res.status(404).json({ error: "not_found", message: "Course not found" });
      return;
    }

    // Check if already enrolled
    const [existing] = await db.select().from(enrollmentsTable)
      .where(and(
        eq(enrollmentsTable.userId, userId),
        eq(enrollmentsTable.courseId, courseId)
      )).limit(1);

    if (existing) {
      res.json({ success: true, message: "Already enrolled in this course" });
      return;
    }

    // Create enrollment
    await db.insert(enrollmentsTable).values({
      userId,
      courseId,
      progress: 0,
    });

    // Increment enrolled count
    await db.update(coursesTable)
      .set({ enrolledCount: course.enrolledCount + 1 })
      .where(eq(coursesTable.id, courseId));

    // Award 50 points for enrolling in a new course
    const [enrollUser] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (enrollUser) {
      await db.update(usersTable)
        .set({ points: enrollUser.points + 50 })
        .where(eq(usersTable.id, userId));
    }

    res.json({ success: true, message: "Successfully enrolled in course" });
  } catch (err) {
    req.log.error({ err }, "Enroll error");
    res.status(500).json({ error: "server_error", message: "Enrollment failed" });
  }
});

/**
 * POST /api/courses/:id/progress
 * Update the current user's progress in a course
 */
router.post("/:id/progress", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "unauthorized", message: "Not authenticated" });
      return;
    }

    const courseId = parseInt(req.params.id, 10);
    const { progress } = req.body;

    if (typeof progress !== "number" || progress < 0 || progress > 100) {
      res.status(400).json({ error: "validation_error", message: "Progress must be between 0 and 100" });
      return;
    }

    // Update enrollment progress
    await db.update(enrollmentsTable)
      .set({
        progress,
        completedAt: progress >= 100 ? new Date() : null,
      })
      .where(and(
        eq(enrollmentsTable.userId, userId),
        eq(enrollmentsTable.courseId, courseId)
      ));

    // If completed, increment user's courses completed and add points
    if (progress >= 100) {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
      if (user) {
        await db.update(usersTable)
          .set({
            coursesCompleted: user.coursesCompleted + 1,
            points: user.points + 500,
          })
          .where(eq(usersTable.id, userId));
      }
    } else {
      // Award smaller amount of points for progress
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
      if (user) {
        await db.update(usersTable)
          .set({ points: user.points + 10 })
          .where(eq(usersTable.id, userId));
      }
    }

    res.json({ success: true, message: "Progress updated" });
  } catch (err) {
    req.log.error({ err }, "Update progress error");
    res.status(500).json({ error: "server_error", message: "Failed to update progress" });
  }
});

export default router;
