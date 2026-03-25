/**
 * AI Chatbot route
 * Provides intelligent responses about courses, user progress, leaderboard,
 * and mentor recommendations using rule-based NLP with dynamic DB queries.
 */
import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, coursesTable, usersTable, enrollmentsTable } from "@workspace/db";

const router: IRouter = Router();

/** Parse tags JSON safely */
function parseTags(t: string): string[] {
  try { return JSON.parse(t); } catch { return []; }
}

/** Get authenticated user ID from session or Bearer token */
function getUserId(req: any): number | null {
  const sessionUserId = req.session?.userId;
  if (sessionUserId) return sessionUserId;
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    try {
      const decoded = Buffer.from(auth.slice(7), "base64").toString();
      const id = parseInt(decoded.split(":")[0], 10);
      return isNaN(id) ? null : id;
    } catch { return null; }
  }
  return null;
}

/**
 * Simple keyword-based intent detection.
 * Returns the detected intent from the user's message.
 */
function detectIntent(msg: string): string {
  const m = msg.toLowerCase();
  if (m.match(/\b(hi|hello|hey|greet|good\s*(morning|afternoon|evening))\b/)) return "greeting";
  if (m.match(/\b(course|learn|study|class|lesson|subject|topic)\b/)) return "courses";
  if (m.match(/\b(progress|complete|finish|done|my course|how am i|status)\b/)) return "progress";
  if (m.match(/\b(leaderboard|rank|ranking|position|top|points|score|standing)\b/)) return "leaderboard";
  if (m.match(/\b(streak|daily|login|consistent|days)\b/)) return "streak";
  if (m.match(/\b(mentor|recommend|suggest|best course|what should|start)\b/)) return "mentor";
  if (m.match(/\b(help|what can|feature|how to|what do)\b/)) return "help";
  if (m.match(/\b(video|call|jitsi|meet|conference)\b/)) return "video";
  if (m.match(/\b(chat|message|talk|community)\b/)) return "chat";
  if (m.match(/\b(badge|achievement|award|trophy)\b/)) return "badges";
  return "fallback";
}

/**
 * POST /api/chatbot
 * Receives a user message and returns a contextual AI-style response.
 */
router.post("/", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== "string") {
      res.status(400).json({ error: "validation_error", message: "Message is required" });
      return;
    }

    const userId = getUserId(req);
    const intent = detectIntent(message.trim());

    let reply = "";

    switch (intent) {
      case "greeting": {
        const greetings = [
          "Hello! 👋 I'm your EduSphere AI assistant. I can help you with course recommendations, tracking your progress, leaderboard rankings, and more. What would you like to know?",
          "Hey there! 🎓 Welcome to EduSphere! Ask me about courses, your progress, or how to climb the leaderboard. I'm here to help!",
          "Hi! Great to see you! 😊 I'm here to guide your learning journey. What can I help you with today?"
        ];
        reply = greetings[Math.floor(Math.random() * greetings.length)];
        break;
      }

      case "courses": {
        // Fetch top-rated courses from DB
        const courses = await db.select().from(coursesTable).orderBy(desc(coursesTable.rating)).limit(5);
        const list = courses.map(c => `• **${c.title}** by ${c.instructor} (${c.level}, ⭐ ${c.rating})`).join("\n");
        reply = `📚 Here are our top-rated courses:\n\n${list}\n\nWe offer courses in Programming, Design, Data Science, and Business. Head to the **Courses** page to enroll! Would you like a recommendation based on your interests?`;
        break;
      }

      case "mentor": {
        // Smart recommendation: suggest beginner courses
        const beginner = await db.select().from(coursesTable)
          .where(eq(coursesTable.level, "Beginner"))
          .orderBy(desc(coursesTable.enrolledCount))
          .limit(3);
        const adv = await db.select().from(coursesTable)
          .where(eq(coursesTable.level, "Intermediate"))
          .orderBy(desc(coursesTable.rating))
          .limit(2);
        const beginnerList = beginner.map(c => `• **${c.title}** — ${c.category}`).join("\n");
        const advList = adv.map(c => `• **${c.title}** — ${c.category}`).join("\n");
        reply = `🎯 **Mentor Recommendations:**\n\n**Start here (Beginner):**\n${beginnerList}\n\n**Level up (Intermediate):**\n${advList}\n\n💡 Tip: Completing courses earns you points and boosts your leaderboard rank! Each completed course awards 500 points.`;
        break;
      }

      case "progress": {
        if (!userId) {
          reply = "Please log in to see your progress. Once logged in, I can show you your enrolled courses, completion rates, and earned points!";
          break;
        }
        const enrollments = await db.select({
          progress: enrollmentsTable.progress,
          completedAt: enrollmentsTable.completedAt,
          title: coursesTable.title,
        })
          .from(enrollmentsTable)
          .leftJoin(coursesTable, eq(enrollmentsTable.courseId, coursesTable.id))
          .where(eq(enrollmentsTable.userId, userId));

        if (enrollments.length === 0) {
          reply = "📊 You haven't enrolled in any courses yet! Head to the **Courses** page and pick something that interests you. Each lesson you complete earns you points!";
        } else {
          const completed = enrollments.filter(e => e.completedAt).length;
          const inProgress = enrollments.filter(e => !e.completedAt && e.progress > 0).length;
          const list = enrollments.map(e => `• ${e.title}: ${e.progress}% complete`).join("\n");
          reply = `📊 **Your Learning Progress:**\n\n${list}\n\n✅ Completed: ${completed} courses\n📖 In progress: ${inProgress} courses\n\nKeep going! You're doing great! 💪`;
        }
        break;
      }

      case "leaderboard": {
        const top5 = await db.select({ name: usersTable.name, points: usersTable.points })
          .from(usersTable)
          .orderBy(desc(usersTable.points))
          .limit(5);
        const list = top5.map((u, i) => `${["🥇","🥈","🥉","4️⃣","5️⃣"][i]} **${u.name}** — ${u.points} pts`).join("\n");
        reply = `🏆 **Current Leaderboard (Top 5):**\n\n${list}\n\nEarn points by:\n• Enrolling in courses (+50 pts)\n• Completing lessons (+10 pts each)\n• Finishing a full course (+500 pts)\n\nCheck the **Leaderboard** page to see your full ranking!`;
        break;
      }

      case "streak": {
        reply = "🔥 **About Streaks:**\n\nYour streak increases every day you log in and are active on EduSphere!\n\n• Log in daily to maintain your streak\n• 7-day streak earns the **Week Streak** 🔥 badge\n• 30-day streak earns the **Month Streak** 💎 badge\n\nStreaks reset if you miss a day, so keep learning consistently! Your streak score also boosts your leaderboard position.";
        break;
      }

      case "badges": {
        reply = "🏅 **EduSphere Badges:**\n\n• 🌱 **Newcomer** — Just joined\n• 📚 **Learner** — Completed first course\n• ⭐ **Rising Star** — 500+ points\n• 🏆 **Champion** — 1000+ points\n• 🔥 **Week Streak** — 7 days in a row\n• 💎 **Month Streak** — 30 days in a row\n• 🎓 **Scholar** — Completed 5+ courses\n\nAll badges appear on your Leaderboard profile!";
        break;
      }

      case "video": {
        reply = "📹 **Video Calling:**\n\nEduSphere has Jitsi Meet video calling built in! You can start or join a video call directly from the **Video Call** page in the sidebar.\n\n• Click \"Start New Meeting\" to create a room\n• Share the room link with classmates or mentors\n• No account or download needed — runs in your browser!\n\nGreat for study sessions and mentor meetings! 🎓";
        break;
      }

      case "chat": {
        reply = "💬 **Community Chat:**\n\nThe chat room is where all EduSphere learners connect in real-time! Powered by Socket.IO for instant messaging.\n\n• Ask questions about courses\n• Share tips and resources\n• Connect with fellow learners\n• Get help from the community\n\nYou can access it from the **Chat** link in the sidebar!";
        break;
      }

      case "help": {
        reply = "🤖 **What I can help you with:**\n\n• 📚 **Courses** — Browse all available courses and get recommendations\n• 📊 **Progress** — Check your learning progress across enrolled courses\n• 🏆 **Leaderboard** — See rankings and how to earn more points\n• 🔥 **Streaks** — Learn about the daily streak system and badges\n• 🎯 **Mentor Tips** — Get personalized course recommendations\n• 📹 **Video Call** — Info about Jitsi Meet integration\n• 💬 **Community** — Learn about the real-time chat feature\n\nJust ask me anything! I'm here to support your learning journey 🚀";
        break;
      }

      default: {
        const fallbacks = [
          "🤔 I'm not quite sure about that, but I can help you with **courses**, **progress tracking**, **leaderboard rankings**, **streak tips**, or **mentor recommendations**. What would you like to know?",
          "Hmm, let me think... 💭 I'm best at answering questions about your **learning journey** — courses, progress, points, streaks, and more. Try asking me something like 'What courses should I take?' or 'How is my progress?'",
          "I didn't quite catch that! 😅 Try asking me about **courses**, your **progress**, the **leaderboard**, or **badges**. I'm here to help you learn more effectively!"
        ];
        reply = fallbacks[Math.floor(Math.random() * fallbacks.length)];
      }
    }

    res.json({ reply, intent });
  } catch (err) {
    req.log.error({ err }, "Chatbot error");
    res.status(500).json({ error: "server_error", message: "Chatbot unavailable" });
  }
});

export default router;
