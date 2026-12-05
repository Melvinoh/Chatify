const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { clerkMiddleware } = require("@clerk/express");
const { clientOrigins } = require("./config/env");
const currentUser = require("./middleware/currentUser");

const app = express();

app.use(helmet());
app.use(cors({ origin: clientOrigins, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(clerkMiddleware());

app.get("/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Authentication and current user
app.use("/api", require("./modules/auth/auth.routes"));

// User search and profile
app.use("/api/users", currentUser, require("./modules/users/user.routes"));

// Chats and messages
app.use("/api/chats", currentUser, require("./modules/chats/chat.routes"));
app.use("/api/groups", currentUser, require("./modules/groups/group.routes"));
// Media uploads
app.use("/api/media", currentUser, require("./modules/media/media.routes"));
app.use("/api/status", currentUser, require("./modules/status/status.routes"));
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || "Server error"
  });
});

module.exports = app;
