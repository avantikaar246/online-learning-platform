/**
 * Server entry point
 * Creates an HTTP server (instead of app.listen) so Socket.IO can attach to it.
 * Socket.IO requires access to the raw HTTP server instance.
 */
import { createServer } from "http";
import app from "./app";
import { logger } from "./lib/logger";
import { setupSocket } from "./lib/socket";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// Create an HTTP server from the Express app
const httpServer = createServer(app);

// Attach Socket.IO to the HTTP server for real-time chat
setupSocket(httpServer);

// Start listening on the configured port
httpServer.listen(port, () => {
  logger.info({ port }, "Server listening with Socket.IO enabled");
});

httpServer.on("error", (err) => {
  logger.error({ err }, "HTTP server error");
  process.exit(1);
});
