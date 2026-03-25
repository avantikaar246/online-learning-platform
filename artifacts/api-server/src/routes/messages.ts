/**
 * Chat messages routes
 * Handles global chat room messages between all users
 */
import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { db, messagesTable, usersTable } from "@workspace/db";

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

/**
 * GET /api/messages
 * Get recent chat messages, joined with user info
 */
router.get("/", async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string || "50", 10), 100);

    // Join messages with users to get display info
    const messages = await db
      .select({
        id: messagesTable.id,
        content: messagesTable.content,
        userId: messagesTable.userId,
        createdAt: messagesTable.createdAt,
        userName: usersTable.name,
        userAvatar: usersTable.avatar,
      })
      .from(messagesTable)
      .leftJoin(usersTable, eq(messagesTable.userId, usersTable.id))
      .orderBy(desc(messagesTable.createdAt))
      .limit(limit);

    // Return in chronological order (oldest first)
    res.json(messages.reverse().map(m => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error({ err }, "Get messages error");
    res.status(500).json({ error: "server_error", message: "Failed to get messages" });
  }
});

/**
 * POST /api/messages
 * Send a new chat message
 */
router.post("/", async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "unauthorized", message: "Please log in to send messages" });
      return;
    }

    const { content } = req.body;
    if (!content || typeof content !== "string" || content.trim().length === 0) {
      res.status(400).json({ error: "validation_error", message: "Message content cannot be empty" });
      return;
    }

    // Get user info for the response
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) {
      res.status(401).json({ error: "unauthorized", message: "User not found" });
      return;
    }

    // Insert the message
    const [message] = await db.insert(messagesTable).values({
      content: content.trim(),
      userId,
    }).returning();

    res.status(201).json({
      id: message.id,
      content: message.content,
      userId: message.userId,
      userName: user.name,
      userAvatar: user.avatar,
      createdAt: message.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Send message error");
    res.status(500).json({ error: "server_error", message: "Failed to send message" });
  }
});

export default router;
