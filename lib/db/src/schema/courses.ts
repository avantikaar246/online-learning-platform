/**
 * Courses table schema
 * Stores educational course data including YouTube video IDs for embedding
 */
import { pgTable, serial, text, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const coursesTable = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  instructor: text("instructor").notNull(),
  /** URL or path to course thumbnail image */
  thumbnail: text("thumbnail"),
  /** Category for filtering: Programming, Design, Data Science, Business */
  category: text("category").notNull(),
  /** Difficulty level: Beginner, Intermediate, Advanced */
  level: text("level").notNull(),
  /** Human-readable duration e.g. "12h 30m" */
  duration: text("duration").notNull(),
  /** Number of lessons in the course */
  lessons: integer("lessons").notNull().default(0),
  /** Average rating out of 5 */
  rating: real("rating").notNull().default(0),
  /** Total number of enrolled students */
  enrolledCount: integer("enrolled_count").notNull().default(0),
  /** YouTube video ID for the course preview/intro video */
  youtubeId: text("youtube_id"),
  /** JSON array of tag strings */
  tags: text("tags").notNull().default("[]"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCourseSchema = createInsertSchema(coursesTable).omit({ id: true, createdAt: true });
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Course = typeof coursesTable.$inferSelect;
