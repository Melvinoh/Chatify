require("dotenv").config();

const http = require("http");
const { port } = require("./config/env");
const connectDB = require("./config/db");
const app = require("./app");
const initSockets = require("./sockets");

async function startServer() {
  try {
    // Connect MongoDB first
    await connectDB();

    // Start HTTP server
    const httpServer = http.createServer(app);

    // Start Socket.IO
    const io = initSockets(httpServer);
    app.set("io", io);

    httpServer.listen(port, () => {
      console.log(`CHATI server running on port ${port}`);
      console.log("Socket.IO enabled");
    });

  } catch (error) {
    console.error("CHATI startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
