/**
 * Socket.IO server setup
 * Provides real-time bidirectional communication for the chat feature.
 * Clients connect and receive messages instantly instead of polling.
 */
import { Server as HttpServer } from "http";
import { Server as SocketServer } from "socket.io";
import { logger } from "./logger";

/** Singleton Socket.IO server instance, exported for use in routes */
let io: SocketServer | null = null;

/** Online user registry: socketId -> { userId, userName } */
const onlineUsers = new Map<string, { userId: number; userName: string }>();

/**
 * Initialize Socket.IO on an existing HTTP server.
 * Call once from index.ts after creating the HTTP server.
 */
export function setupSocket(httpServer: HttpServer): SocketServer {
  io = new SocketServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    // Allow both polling and WebSocket transports
    transports: ["polling", "websocket"],
  });

  io.on("connection", (socket) => {
    logger.info({ socketId: socket.id }, "Socket client connected");

    /**
     * Client sends this event when they log in.
     * Stores user info and broadcasts online count.
     */
    socket.on("user_connected", (data: { userId: number; userName: string }) => {
      onlineUsers.set(socket.id, data);
      io!.emit("online_count", onlineUsers.size);
      logger.info({ socketId: socket.id, userName: data.userName }, "User joined chat");
    });

    /**
     * Client sends this when they post a message in chat.
     * Server receives it and broadcasts to ALL connected clients including sender.
     */
    socket.on("chat_message", (message: {
      id: number;
      content: string;
      userId: number;
      userName: string;
      userAvatar: string | null;
      createdAt: string;
    }) => {
      // Broadcast the message to every connected client
      io!.emit("new_message", message);
      logger.info({ messageId: message.id, userId: message.userId }, "Message broadcast via socket");
    });

    /** Client disconnects: remove from online users and update count */
    socket.on("disconnect", () => {
      const user = onlineUsers.get(socket.id);
      onlineUsers.delete(socket.id);
      io!.emit("online_count", onlineUsers.size);
      logger.info({ socketId: socket.id, userName: user?.userName }, "Socket client disconnected");
    });
  });

  logger.info("Socket.IO server initialized");
  return io;
}

/** Get current online user count */
export function getOnlineCount(): number {
  return onlineUsers.size;
}

/** Get the Socket.IO instance (after setup) */
export function getSocketIO(): SocketServer | null {
  return io;
}
