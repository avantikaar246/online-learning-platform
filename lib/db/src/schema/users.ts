/**
 * Users table schema
 * Stores user accounts, points, streaks, and stats for the leaderboard
 */
import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  /** Hashed password stored as SHA-256 hex string */
  passwordHash: text("password_hash").notNull(),
  avatar: text("avatar"),
  /** Total XP points accumulated through course activity */
  points: integer("points").notNull().default(0),
  /** Current consecutive learning streak in days */
  streak: integer("streak").notNull().default(0),
  /** Number of courses fully completed (progress = 100%) */
  coursesCompleted: integer("courses_completed").notNull().default(0),
  /** Timestamp of last login — used to calculate/update daily streak */
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
