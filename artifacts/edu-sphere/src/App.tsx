/**
 * App root — sets up routing, providers, and global fetch interceptor.
 *
 * Global fetch interceptor:
 *   Attaches "Authorization: Bearer <token>" to every API request
 *   so the server can identify the current user via JWT-style token.
 *
 * Routes:
 *   / or /login  → AuthPage (redirect to /dashboard if logged in)
 *   /dashboard   → Dashboard (protected)
 *   /courses     → Courses list (protected)
 *   /courses/:id → Course detail with YouTube video (protected)
 *   /chat        → Real-time Socket.IO chat (protected)
 *   /video-call  → Jitsi Meet video calling (protected)
 *   /leaderboard → Global rankings (protected)
 */
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

// Page imports
import AuthPage from "@/pages/auth";
import Dashboard from "@/pages/dashboard";
import CoursesPage from "@/pages/courses";
import CourseDetail from "@/pages/course-detail";
import ChatPage from "@/pages/chat";
import VideoCallPage from "@/pages/video-call";
import LeaderboardPage from "@/pages/leaderboard";

// Global components
import { AIChatbot } from "@/components/chatbot";

/**
 * Global fetch interceptor — attaches Bearer token to every request.
 * Must be set up before any API calls are made.
 */
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const [resource, config] = args;
  const token = localStorage.getItem("edu_token");

  if (token) {
    const headers = new Headers(config?.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return originalFetch(resource, { ...config, headers });
  }
  return originalFetch(...args);
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000, // 30s cache
    },
  },
});

function Router() {
  return (
    <Switch>
      {/* Auth */}
      <Route path="/" component={AuthPage} />
      <Route path="/login" component={AuthPage} />

      {/* Protected pages */}
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/courses" component={CoursesPage} />
      <Route path="/courses/:id" component={CourseDetail} />
      <Route path="/chat" component={ChatPage} />
      <Route path="/video-call" component={VideoCallPage} />
      <Route path="/leaderboard" component={LeaderboardPage} />

      {/* 404 fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
          {/* Floating AI chatbot — shown on all pages when logged in */}
          <AIChatbot />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
