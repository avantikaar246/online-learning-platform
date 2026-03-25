# EduSphere - Educational SaaS Platform

## Overview

EduSphere is a modern educational SaaS platform with a dark glassmorphism design. It features a full-stack architecture with React + Vite frontend and Express + PostgreSQL backend.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (Tailwind CSS, Framer Motion, Lucide React)
- **Backend**: Express 5 API server with Socket.IO
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (zod/v4), drizzle-zod
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Real-time**: Socket.IO (WebSocket + polling fallback)
- **Video calling**: Jitsi Meet (embedded iframe, no API key needed)

## Features

- **Login/Signup Page**: Dark gradient, glassmorphism card, animated sign-in/register tabs
- **Dashboard**: Sidebar nav, stats cards (points/streak/completed/rank), enrolled courses, recommendations
- **Courses Page**: Search, category filters, course grid with cards, enroll/progress tracking
- **Course Detail**: YouTube embedded videos (accessibility-compliant), syllabus accordion, progress tracking (+10 pts/lesson, +500 pts on completion)
- **Chat Page**: Real-time Socket.IO community chat with online user count indicator, WebSocket + polling fallback
- **Video Call Page**: Jitsi Meet video calling — start new meeting or join by room code, embedded iframe
- **Leaderboard**: Ranked users with points, streaks, animated podium for top 3, badges
- **AI Chatbot**: Floating widget (bottom-right) with rule-based intelligent responses, reads course/leaderboard data from DB in real-time
- **Streak System**: Daily login streak tracking — increments on consecutive daily logins, resets if days skipped, +5 points per daily login bonus

## Design System

- **Theme**: Dark navy/purple glassmorphism
- `glass-card` utility: `bg-white/5 backdrop-blur-xl border border-white/10`
- `glass-panel`: Sidebar and overlays
- **Gradients**: Primary (violet/purple) → Accent (cyan/blue)
- **Animations**: Framer Motion throughout (page transitions, stagger, spring physics)
- **Typography**: `font-display` for headings

## Architecture

### Backend (artifacts/api-server)
- **Entry**: `src/index.ts` — creates HTTP server (for Socket.IO), attaches Socket.IO, then listens
- **Socket**: `src/lib/socket.ts` — handles real-time chat events (`user_connected`, `chat_message`, `new_message`, `online_count`)
- **Auth**: `src/routes/auth.ts` — SHA-256 password hashing, Bearer token (base64 userId:timestamp), session fallback, streak calculation
- **Chatbot**: `src/routes/chatbot.ts` — intent detection (keyword NLP), dynamic DB queries for courses/leaderboard/progress
- **Build**: esbuild via `build.mjs`, native modules externalized (bufferutil, utf-8-validate for Socket.IO)

### Frontend (artifacts/edu-sphere)
- **Entry**: `src/App.tsx` — global fetch interceptor for Bearer token, React Query, routing
- **Routes**: `/` (auth), `/dashboard`, `/courses`, `/courses/:id`, `/chat`, `/video-call`, `/leaderboard`
- **Chat**: `src/pages/chat.tsx` — Socket.IO client, REST API for history, WebSocket for real-time delivery
- **Chatbot widget**: `src/components/chatbot.tsx` — floating bottom-right, AnimatePresence animations, suggestion chips

## Database Schema

Tables: `users`, `courses`, `enrollments`, `messages`

Users table key columns:
- `points` — XP accumulated from course activity
- `streak` — consecutive daily login count
- `courses_completed` — count of 100% completed courses
- `last_login_at` — timestamp for streak calculation

## Auth

- Passwords: SHA-256 + salt (`PASSWORD_SALT` env var, defaults to `edusphere_salt_2025`)
- Token: Base64-encoded `userId:timestamp` stored in `localStorage` as `edu_token`
- Global fetch interceptor in `App.tsx` adds `Authorization: Bearer <token>` to all requests
- Server checks session first, then Bearer token header fallback

## Seeded Data

- 10 courses (various categories: Programming, Design, Data Science, Business)
- 5 demo users (passwords stored as `demo_hash` — these are seeded users, create a new account to log in)
- 10 chat messages
- Use the registration form to create a real account

## Workflow Commands

```bash
pnpm --filter @workspace/api-server run dev   # Start API server (port auto-assigned)
pnpm --filter @workspace/edu-sphere run dev   # Start frontend (port auto-assigned)
```
