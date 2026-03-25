/**
 * Main router — mounts all sub-routers
 * All routes are prefixed with /api by app.ts
 */
import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import coursesRouter from "./courses";
import messagesRouter from "./messages";
import leaderboardRouter from "./leaderboard";
import usersRouter from "./users";
import chatbotRouter from "./chatbot";

const router: IRouter = Router();

// Health check: GET /api/healthz
router.use(healthRouter);

// Auth: POST /api/auth/register, /api/auth/login, /api/auth/logout, GET /api/auth/me
router.use("/auth", authRouter);

// Courses: GET /api/courses, GET /api/courses/:id, POST /api/courses/:id/enroll, /progress
router.use("/courses", coursesRouter);

// Chat messages: GET /api/messages, POST /api/messages
router.use("/messages", messagesRouter);

// Leaderboard: GET /api/leaderboard
router.use("/leaderboard", leaderboardRouter);

// User-specific: GET /api/user/enrollments
router.use("/user", usersRouter);

// AI Chatbot: POST /api/chatbot
router.use("/chatbot", chatbotRouter);

export default router;
