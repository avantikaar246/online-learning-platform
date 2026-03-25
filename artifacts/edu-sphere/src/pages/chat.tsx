/**
 * Chat Page — Real-time community chat powered by Socket.IO
 *
 * Architecture:
 * - Connects to the Socket.IO server on mount
 * - Emits "user_connected" to register presence
 * - Emits "chat_message" when sending a message (API call + socket emit)
 * - Listens for "new_message" events for instant message updates
 * - Falls back gracefully if socket disconnects
 */
import { AppLayout } from "@/components/layout/app-layout";
import { useSendMessage, useGetMessages, useGetCurrentUser } from "@workspace/api-client-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Loader2, MessageSquare, Wifi, WifiOff, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";

/** Shape of a chat message for display */
interface ChatMessage {
  id: number;
  content: string;
  userId: number;
  userName: string;
  userAvatar: string | null;
  createdAt: string;
}

export default function ChatPage() {
  const { data: user } = useGetCurrentUser();
  // Initial messages loaded from the REST API (history)
  const { data: initialMessages, isLoading } = useGetMessages({ limit: 100 });
  const sendMutation = useSendMessage();
  const queryClient = useQueryClient();

  const [content, setContent] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  // Populate initial messages from REST API
  useEffect(() => {
    if (initialMessages) {
      setMessages(initialMessages as ChatMessage[]);
    }
  }, [initialMessages]);

  /** Connect to Socket.IO and register event handlers */
  useEffect(() => {
    if (!user) return;

    // Connect to the same origin (the API server handles socket at /api path)
    const socket = io(window.location.origin, {
      path: "/socket.io",
      transports: ["polling", "websocket"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      // Register this user's presence in the chat room
      socket.emit("user_connected", {
        userId: user.id,
        userName: user.name,
      });
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
    });

    /** Receive a new message in real-time — append to message list */
    socket.on("new_message", (message: ChatMessage) => {
      setMessages(prev => {
        // Avoid duplicate messages (in case we already added optimistically)
        if (prev.some(m => m.id === message.id)) return prev;
        return [...prev, message];
      });
    });

    /** Online user count update */
    socket.on("online_count", (count: number) => {
      setOnlineCount(count);
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  /** Auto-scroll to the latest message */
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  /**
   * Handle send:
   * 1. POST message to REST API (persists to DB and returns with ID)
   * 2. Emit "chat_message" via Socket.IO so all connected clients see it instantly
   */
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !user) return;

    try {
      const sent = await sendMutation.mutateAsync({ data: { content: content.trim() } });
      setContent("");

      // Broadcast via socket so all connected users receive it instantly
      const messagePayload: ChatMessage = {
        id: (sent as any).id,
        content: (sent as any).content,
        userId: user.id,
        userName: user.name,
        userAvatar: user.avatar ?? null,
        createdAt: (sent as any).createdAt,
      };

      if (socketRef.current?.connected) {
        socketRef.current.emit("chat_message", messagePayload);
      } else {
        // Socket offline fallback: add message locally
        setMessages(prev => [...prev, messagePayload]);
        queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      }
    } catch (err) {
      console.error("Failed to send message", err);
    }
  };

  /** Send on Enter key (Shift+Enter for newline) */
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(e as any);
    }
  };

  return (
    <AppLayout>
      <div className="h-[calc(100vh-8rem)] flex flex-col glass-card rounded-3xl overflow-hidden border border-white/10">
        {/* Header */}
        <div className="p-4 md:p-6 border-b border-white/10 bg-black/20 backdrop-blur-md flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold">Community Chat</h2>
              <p className="text-xs text-muted-foreground flex items-center gap-2">
                {/* Real-time connection indicator */}
                {isConnected ? (
                  <>
                    <Wifi className="w-3 h-3 text-green-500" />
                    <span className="text-green-400">Real-time</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 text-yellow-500" />
                    <span className="text-yellow-400">Connecting...</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Online user count badge */}
          {onlineCount > 0 && (
            <div className="flex items-center gap-2 glass-card px-3 py-1.5 rounded-full border border-green-500/20">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <Users className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs font-medium text-green-400">{onlineCount} online</span>
            </div>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-gradient-to-b from-transparent to-black/10">
          {isLoading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
              <MessageSquare className="w-16 h-16 mb-4" />
              <p>Be the first to say hello!</p>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => {
                const isMe = msg.userId === user?.id;
                const showAvatar = !isMe && (idx === 0 || messages[idx - 1].userId !== msg.userId);

                return (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    key={msg.id}
                    className={cn(
                      "flex flex-col w-full max-w-[80%]",
                      isMe ? "ml-auto items-end" : "mr-auto items-start"
                    )}
                  >
                    <div className="flex items-end gap-2">
                      {/* Avatar for other users */}
                      {!isMe && (
                        <div className="w-8 h-8 shrink-0 rounded-full overflow-hidden bg-white/10 mb-1">
                          {showAvatar && (
                            <img
                              src={msg.userAvatar || `${import.meta.env.BASE_URL}images/avatar-placeholder.png`}
                              alt={msg.userName}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                      )}

                      <div className="flex flex-col gap-1">
                        {showAvatar && !isMe && (
                          <span className="text-xs text-muted-foreground ml-1 font-medium">{msg.userName}</span>
                        )}
                        {/* Message bubble */}
                        <div className={cn(
                          "px-4 py-2.5 rounded-2xl shadow-sm text-sm whitespace-pre-wrap leading-relaxed",
                          isMe
                            ? "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground rounded-br-sm shadow-primary/20"
                            : "bg-white/10 border border-white/5 text-foreground rounded-bl-sm"
                        )}>
                          {msg.content}
                        </div>
                        <span className={cn(
                          "text-[10px] text-muted-foreground mt-0.5",
                          isMe ? "text-right mr-1" : "ml-1"
                        )}>
                          {format(new Date(msg.createdAt), "h:mm a")}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-black/40 border-t border-white/10 backdrop-blur-xl shrink-0">
          <form onSubmit={handleSend} className="relative flex items-center gap-3">
            <input
              type="text"
              autoComplete="off"
              value={content}
              onChange={e => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isConnected ? "Type a message... (Enter to send)" : "Connecting to chat..."}
              className="flex-1 bg-white/5 border border-white/10 rounded-full py-3 pl-5 pr-14 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
            />
            <button
              type="submit"
              disabled={!content.trim() || sendMutation.isPending}
              className="absolute right-2 p-2.5 bg-gradient-to-r from-primary to-accent text-white rounded-full hover:opacity-90 transition-all disabled:opacity-40 shadow-lg shadow-primary/20"
              aria-label="Send message"
            >
              {sendMutation.isPending
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Send className="w-4 h-4" />
              }
            </button>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
