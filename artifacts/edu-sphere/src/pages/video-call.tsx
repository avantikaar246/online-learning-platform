/**
 * Video Call Page — Jitsi Meet Integration
 *
 * Uses Jitsi Meet's free hosted service (meet.jit.si) to provide
 * zero-configuration video calling directly in the browser.
 * No API key or account required for Jitsi Meet.
 *
 * Room naming convention: "EduSphere-" + a short room code
 * This ensures rooms are namespaced to EduSphere to avoid collisions.
 */
import { AppLayout } from "@/components/layout/app-layout";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Video, Copy, ExternalLink, Users, Plus, Hash } from "lucide-react";
import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";

/** Generate a random alphanumeric room code */
function generateRoomCode(length = 8): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

/** Build a Jitsi Meet URL for a given room code */
function buildJitsiUrl(roomCode: string): string {
  return `https://meet.jit.si/EduSphere-${roomCode}`;
}

export default function VideoCallPage() {
  const { data: user } = useGetCurrentUser();
  const [roomCode, setRoomCode] = useState<string>("");
  const [joinCode, setJoinCode] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [activeRoom, setActiveRoom] = useState<string | null>(null);

  /** Create a new meeting room with a random code */
  const handleStartMeeting = useCallback(() => {
    const code = generateRoomCode();
    setRoomCode(code);
    setActiveRoom(code);
  }, []);

  /** Join an existing room by code */
  const handleJoinRoom = useCallback(() => {
    const code = joinCode.trim().replace(/^EduSphere-/i, "");
    if (!code) return;
    setRoomCode(code);
    setActiveRoom(code);
  }, [joinCode]);

  /** Copy the Jitsi meeting link to clipboard */
  const handleCopyLink = useCallback(() => {
    if (!roomCode) return;
    navigator.clipboard.writeText(buildJitsiUrl(roomCode));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [roomCode]);

  /** Open meeting in a new tab (recommended for full feature access) */
  const handleOpenInTab = useCallback(() => {
    if (!roomCode) return;
    window.open(buildJitsiUrl(roomCode), "_blank", "noopener,noreferrer");
  }, [roomCode]);

  return (
    <AppLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8 pb-12"
      >
        {/* Header */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-accent/20 flex items-center justify-center border border-accent/30">
              <Video className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h1 className="text-3xl font-display font-bold">Video Call</h1>
              <p className="text-muted-foreground text-sm">Powered by Jitsi Meet — no account required</p>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Start New Meeting Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card rounded-2xl p-6 border border-white/10 space-y-4"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
                <Plus className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg">Start New Meeting</h2>
                <p className="text-xs text-muted-foreground">Generate a unique room for your session</p>
              </div>
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed">
              Create a video call room instantly. Share the link with classmates or your mentor to join.
              Works in any browser — no download needed.
            </p>

            <button
              onClick={handleStartMeeting}
              className="w-full py-3 px-6 bg-gradient-to-r from-primary to-accent rounded-xl font-bold text-white shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:opacity-90 transition-all flex items-center justify-center gap-2 group"
            >
              <Video className="w-5 h-5 group-hover:scale-110 transition-transform" />
              Start New Meeting
            </button>
          </motion.div>

          {/* Join Existing Room Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 }}
            className="glass-card rounded-2xl p-6 border border-white/10 space-y-4"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg">Join a Room</h2>
                <p className="text-xs text-muted-foreground">Enter a room code shared with you</p>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={joinCode}
                  onChange={e => setJoinCode(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleJoinRoom()}
                  placeholder="Room code or full link"
                  autoComplete="off"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                />
              </div>
              <button
                onClick={handleJoinRoom}
                disabled={!joinCode.trim()}
                className="px-4 py-3 bg-accent/20 border border-accent/30 text-accent rounded-xl font-semibold hover:bg-accent hover:text-background transition-all disabled:opacity-40"
              >
                Join
              </button>
            </div>
          </motion.div>
        </div>

        {/* Active Meeting Panel */}
        {activeRoom && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-2xl p-6 border border-primary/20 bg-primary/5 space-y-5"
          >
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs font-bold text-green-400 uppercase tracking-wider">Meeting Ready</span>
                </div>
                <h3 className="text-xl font-display font-bold">Room: <span className="text-primary font-mono">EduSphere-{activeRoom}</span></h3>
                <p className="text-sm text-muted-foreground mt-1 font-mono break-all">
                  {buildJitsiUrl(activeRoom)}
                </p>
              </div>

              <div className="flex gap-2 shrink-0">
                {/* Copy link button */}
                <button
                  onClick={handleCopyLink}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all",
                    copied
                      ? "bg-green-500/20 border-green-500/40 text-green-400"
                      : "bg-white/5 border-white/10 text-muted-foreground hover:border-white/20 hover:text-foreground"
                  )}
                >
                  <Copy className="w-4 h-4" />
                  {copied ? "Copied!" : "Copy Link"}
                </button>

                {/* Open in new tab button */}
                <button
                  onClick={handleOpenInTab}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-primary to-accent text-white shadow-lg shadow-primary/20 hover:opacity-90 transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open Meeting
                </button>
              </div>
            </div>

            {/* Embedded Jitsi Meet iframe */}
            <div className="aspect-video w-full rounded-xl overflow-hidden border border-white/10 bg-black shadow-2xl">
              <iframe
                src={`https://meet.jit.si/EduSphere-${activeRoom}#userInfo.displayName="${encodeURIComponent(user?.name || "EduSphere User")}"`}
                title={`EduSphere Video Call — Room ${activeRoom}`}
                allow="camera; microphone; fullscreen; display-capture; autoplay"
                className="w-full h-full"
                style={{ border: "none" }}
              />
            </div>

            <p className="text-xs text-muted-foreground text-center">
              💡 Tip: Click <strong>"Open Meeting"</strong> to launch in a new tab for the best experience. Share the room link with anyone to let them join.
            </p>
          </motion.div>
        )}

        {/* Features Info */}
        {!activeRoom && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4"
          >
            {[
              { icon: "🎥", label: "HD Video", desc: "Crystal clear video quality" },
              { icon: "🎙️", label: "Audio", desc: "High-quality audio with noise cancellation" },
              { icon: "🖥️", label: "Screen Share", desc: "Share your screen for collaborative study" },
              { icon: "🔒", label: "Secure", desc: "End-to-end encrypted sessions" },
            ].map(f => (
              <div key={f.label} className="glass-card rounded-xl p-4 border border-white/5 text-center">
                <div className="text-3xl mb-2">{f.icon}</div>
                <div className="font-semibold text-sm">{f.label}</div>
                <div className="text-xs text-muted-foreground mt-1">{f.desc}</div>
              </div>
            ))}
          </motion.div>
        )}
      </motion.div>
    </AppLayout>
  );
}
