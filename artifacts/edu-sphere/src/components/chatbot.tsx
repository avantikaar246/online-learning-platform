/**
 * AI Chatbot Widget — Floating assistant for EduSphere
 *
 * A floating bottom-right chat button that expands into a chat window.
 * Sends messages to POST /api/chatbot and displays formatted responses.
 *
 * The chatbot knows about:
 * - Available courses and recommendations
 * - User progress and enrollment status
 * - Leaderboard rankings and scoring
 * - Streak system and badge rewards
 * - Video calling and community chat features
 */
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, X, Send, Loader2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

interface ChatMessage {
  id: number;
  role: "user" | "bot";
  content: string;
  timestamp: Date;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 0,
  role: "bot",
  content: "👋 Hi! I'm your **EduSphere AI Assistant**. I can help you with:\n\n• Course recommendations\n• Tracking your progress\n• Leaderboard info\n• Streak tips & badges\n• Video call & chat features\n\nWhat would you like to know? 🚀",
  timestamp: new Date(),
};

/** Render simple markdown-like formatting (bold, bullets) */
function renderContent(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    // Render **bold** text
    const parts = line.split(/\*\*(.*?)\*\*/g);
    const rendered = parts.map((part, j) =>
      j % 2 === 1 ? <strong key={j} className="font-semibold text-primary">{part}</strong> : part
    );
    return (
      <span key={i} className="block leading-relaxed">
        {rendered}
        {i < lines.length - 1 && <br />}
      </span>
    );
  });
}

export function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasNewMessage, setHasNewMessage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const idCounter = useRef(1);

  useEffect(() => {
    if (isOpen) {
      setHasNewMessage(false);
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, messages]);

  /**
   * Send a message to the chatbot API.
   * Adds user message immediately, then waits for AI response.
   */
  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMessage: ChatMessage = {
      id: idCounter.current++,
      role: "user",
      content: trimmed,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });

      const data = await res.json();
      const botMessage: ChatMessage = {
        id: idCounter.current++,
        role: "bot",
        content: res.ok ? data.reply : "Sorry, I encountered an error. Please try again!",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, botMessage]);

      // Show notification dot if chat is closed
      if (!isOpen) setHasNewMessage(true);
    } catch {
      setMessages(prev => [...prev, {
        id: idCounter.current++,
        role: "bot",
        content: "Connection error. Please check your internet and try again.",
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  /** Quick suggestion chips for easy first questions */
  const suggestions = [
    "Recommend a course",
    "Check my progress",
    "Leaderboard info",
    "How do streaks work?",
  ];

  return (
    <>
      {/* Floating Chat Button */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="w-80 md:w-96 h-[28rem] flex flex-col glass-card rounded-2xl border border-white/15 shadow-2xl shadow-black/60 overflow-hidden"
            >
              {/* Chatbot Header */}
              <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-primary/20 to-accent/10 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">EduSphere AI</p>
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                      <p className="text-[10px] text-muted-foreground">Online — ready to help</p>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Minimize chatbot"
                >
                  <Minimize2 className="w-4 h-4" />
                </button>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map(msg => (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex gap-2 max-w-[90%]",
                      msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                    )}
                  >
                    {/* Bot avatar */}
                    {msg.role === "bot" && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                    <div className="flex flex-col gap-1">
                      <div className={cn(
                        "px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed",
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground rounded-tr-sm"
                          : "bg-white/8 border border-white/8 text-foreground rounded-tl-sm"
                      )}>
                        {renderContent(msg.content)}
                      </div>
                      <span className={cn(
                        "text-[9px] text-muted-foreground",
                        msg.role === "user" ? "text-right" : "text-left ml-1"
                      )}>
                        {format(msg.timestamp, "h:mm a")}
                      </span>
                    </div>
                  </div>
                ))}

                {/* Loading indicator */}
                {isLoading && (
                  <div className="flex gap-2 mr-auto">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5 text-white" />
                    </div>
                    <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-white/8 border border-white/8 flex items-center gap-1">
                      {[0, 1, 2].map(i => (
                        <motion.div
                          key={i}
                          className="w-1.5 h-1.5 rounded-full bg-muted-foreground"
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1, delay: i * 0.2, repeat: Infinity }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Suggestion chips (only at start) */}
                {messages.length <= 1 && !isLoading && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {suggestions.map(s => (
                      <button
                        key={s}
                        onClick={() => { setInput(s); }}
                        className="text-xs px-3 py-1.5 rounded-full bg-white/8 border border-white/10 text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-primary/10 transition-all"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="px-3 py-3 border-t border-white/10 bg-black/20 shrink-0">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask me anything..."
                    autoComplete="off"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/40 transition-all"
                  />
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || isLoading}
                    className="p-2.5 bg-gradient-to-r from-primary to-accent text-white rounded-xl hover:opacity-90 transition-all disabled:opacity-40 shadow-md shadow-primary/20"
                    aria-label="Send message"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Toggle Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(prev => !prev)}
          className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-primary to-accent text-white shadow-xl shadow-primary/30 flex items-center justify-center transition-all hover:shadow-primary/50"
          aria-label={isOpen ? "Close AI assistant" : "Open AI assistant"}
        >
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}>
                <X className="w-6 h-6" />
              </motion.div>
            ) : (
              <motion.div key="bot" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }}>
                <Bot className="w-6 h-6" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* New message notification dot */}
          {!isOpen && hasNewMessage && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 border-2 border-background animate-pulse"
            />
          )}
        </motion.button>
      </div>
    </>
  );
}
