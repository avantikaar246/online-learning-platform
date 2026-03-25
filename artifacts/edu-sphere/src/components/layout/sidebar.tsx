/**
 * Sidebar Navigation
 * Provides persistent navigation for all authenticated pages.
 * Responsive: desktop sidebar + mobile slide-in drawer with overlay.
 * Includes animated active indicator using Framer Motion layoutId.
 */
import { Link, useLocation } from "wouter";
import { useLogout } from "@workspace/api-client-react";
import {
  LayoutDashboard,
  BookOpen,
  MessageSquare,
  Trophy,
  Video,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

/** All sidebar navigation links */
const navItems = [
  { href: "/dashboard",   label: "Dashboard",       icon: LayoutDashboard },
  { href: "/courses",     label: "Courses",          icon: BookOpen },
  { href: "/chat",        label: "Community Chat",   icon: MessageSquare },
  { href: "/video-call",  label: "Video Call",       icon: Video },
  { href: "/leaderboard", label: "Leaderboard",      icon: Trophy },
];

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const logoutMutation = useLogout();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // Ignore server-side errors
    } finally {
      localStorage.removeItem("edu_token");
      setLocation("/");
    }
  };

  /** The inner sidebar content — shared between desktop and mobile */
  const SidebarContent = ({ onNav }: { onNav?: () => void }) => (
    <div className="flex flex-col h-full w-64 glass-panel border-r border-white/10 p-6 z-50">
      {/* Brand logo */}
      <div className="flex items-center gap-3 mb-10 pl-2">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
          <img
            src={`${import.meta.env.BASE_URL}images/logo.png`}
            alt="EduSphere logo"
            className="w-5 h-5 object-contain"
          />
        </div>
        <h1 className="text-xl font-bold font-display tracking-wide text-foreground">
          Edu<span className="text-primary">Sphere</span>
        </h1>
      </div>

      {/* Nav links */}
      <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
        {navItems.map((item) => {
          const isActive = location === item.href || location.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNav}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium group relative overflow-hidden",
                isActive
                  ? "text-primary-foreground bg-primary/10 border border-primary/20 shadow-inner"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"
              )}
            >
              {/* Animated active indicator — slides between items */}
              {isActive && (
                <motion.div
                  layoutId="active-nav"
                  className="absolute inset-0 bg-gradient-to-r from-primary/20 to-transparent border-l-2 border-primary rounded-xl"
                  initial={false}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <item.icon className={cn(
                "w-5 h-5 z-10 transition-colors shrink-0",
                isActive ? "text-primary" : "group-hover:text-foreground"
              )} />
              <span className="z-10 truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sign out button */}
      <div className="mt-auto pt-6 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200 font-medium"
          aria-label="Sign out of EduSphere"
        >
          <LogOut className="w-5 h-5 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle button */}
      <button
        className="md:hidden fixed top-4 left-4 z-50 p-2 glass-card rounded-lg shadow-lg"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close navigation" : "Open navigation"}
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Desktop sidebar — always visible on md+ */}
      <div className="hidden md:block h-screen sticky top-0 shrink-0">
        <SidebarContent />
      </div>

      {/* Mobile sidebar — slides in from left */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", bounce: 0, duration: 0.35 }}
            className="fixed inset-y-0 left-0 z-40 md:hidden shadow-2xl"
          >
            <SidebarContent onNav={() => setIsOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile backdrop overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
          />
        )}
      </AnimatePresence>
    </>
  );
}
