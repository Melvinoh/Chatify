const { Server } = require("socket.io");
const { randomUUID } = require("crypto");
const { verifyToken } = require("@clerk/backend");
const { clientOrigins } = require("../config/env");
const User = require("../modules/users/user.model");
const Chat = require("../modules/chats/chat.model");

const onlineUsers = new Map();
const activeCalls = new Map();

module.exports = function initSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: clientOrigins,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const payload = await verifyToken(token, {
        secretKey: process.env.CLERK_SECRET_KEY,
      });

      const user = await User.findOne({ clerkId: payload.sub });

      if (!user) {
        return next(new Error("CHATI user not found"));
      }

      socket.data.userId = String(user._id);
      next();
    } catch (err) {
      console.error("Socket authentication failed:", err.message);
      next(new Error("Invalid authentication token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;

    console.log("Authenticated socket connected:", socket.id);

    // Personal room receives messages on every device.
    socket.join(`user:${userId}`);

    let activeChatId = null;
    let typing = false;

    function stopTyping() {
      if (!activeChatId || !typing) return;

      socket.to(`chat:${activeChatId}`).emit("user-typing", {
        chatId: activeChatId,
        userId,
        typing: false
      });

      typing = false;
    }


    let connections = onlineUsers.get(userId);

    if (!connections) {
      connections = new Set();
      onlineUsers.set(userId, connections);
    }

    const wasOffline = connections.size === 0;
    connections.add(socket.id);

    socket.emit("presence-snapshot", Array.from(onlineUsers.keys()));

    if (wasOffline) {
      io.emit("user-status", {
        userId,
        online: true,
        lastSeen: null,
      });
    }

    socket.on("join-chat", async (chatId, callback) => {
      try {
        const chat = await Chat.findOne({
          _id: chatId,
          members: userId,
        });

        if (!chat) {
          if (typeof callback === "function") {
            callback({ ok: false, error: "Chat not found" });
          }
          return;
        }

        if (activeChatId && activeChatId !== String(chatId)) {
          stopTyping();
          socket.leave(`chat:${activeChatId}`);
        }

        socket.join(`chat:${chatId}`);
        activeChatId = String(chatId);
        console.log("CHAT ROOM JOINED:", userId, activeChatId);

        if (typeof callback === "function") {
          callback({ ok: true });
        }
      } catch (err) {
        if (typeof callback === "function") {
          callback({ ok: false, error: "Could not join chat" });
        }
      }
    });

    socket.on("leave-chat", (chatId) => {
      if (!activeChatId || activeChatId !== String(chatId)) return;

      stopTyping();
      socket.leave(`chat:${activeChatId}`);
      activeChatId = null;
    });

    socket.on("typing", (data) => {
      console.log("TYPING EVENT RECEIVED:", userId, data, "ACTIVE CHAT:", activeChatId);
      if (
        !data ||
        !activeChatId ||
        activeChatId !== String(data.chatId) ||
        !socket.rooms.has(`chat:${activeChatId}`)
      ) return;

      if (data.isTyping) {
        if (typing) return;

        typing = true;

        console.log("SENDING TYPING TO ROOM:", activeChatId);
        socket.to(`chat:${activeChatId}`).emit("user-typing", {
          chatId: activeChatId,
          userId,
          typing: true
        });
      } else {
        stopTyping();
      }
    });


    // VOICE CALL SIGNALING

    socket.on("call:start", async (data, callback) => {
      try {
        const chatId = String(data?.chatId || "");
        const toUserId = String(data?.toUserId || "");
        const offer = data?.offer;
        const callType = data?.callType === "video" ? "video" : "audio";

        if (!chatId || !toUserId || !offer) {
          return callback?.({ ok: false, error: "Missing call information" });
        }

        if (toUserId === userId) {
          return callback?.({ ok: false, error: "Cannot call yourself" });
        }

        const chat = await Chat.findOne({
          _id: chatId,
          members: { $all: [userId, toUserId] },
          isGroup: false
        });

        if (!chat) {
          return callback?.({ ok: false, error: "You cannot call this user" });
        }

        const busy = [...activeCalls.values()].some(
          call => call.callerId === userId ||
                  call.calleeId === userId ||
                  call.callerId === toUserId ||
                  call.calleeId === toUserId
        );

        if (busy) {
          return callback?.({ ok: false, error: "One user is already on a call" });
        }

        const caller = await User.findById(userId).select("name email");

        const callId = randomUUID();

        activeCalls.set(callId, {
          callId,
          chatId,
          callerId: userId,
          calleeId: toUserId,
          state: "ringing",
          callType
        });

        io.to(`user:${toUserId}`).emit("call:incoming", {
          callId,
          chatId,
          callType,
          fromUserId: userId,
          fromName: caller?.name || caller?.email || "CHATI user",
          offer
        });

        callback?.({ ok: true, callId });
      } catch (err) {
        console.error("Call start failed:", err.message);
        callback?.({ ok: false, error: "Could not start call" });
      }
    });

    socket.on("call:accept", (data, callback) => {
      const call = activeCalls.get(String(data?.callId || ""));

      if (!call || call.calleeId !== userId || call.state !== "ringing") {
        return callback?.({ ok: false, error: "Call is no longer available" });
      }

      if (!data?.answer) {
        return callback?.({ ok: false, error: "Missing call answer" });
      }

      call.state = "connected";

      io.to(`user:${call.callerId}`).emit("call:accepted", {
        callId: call.callId,
        answer: data.answer
      });

      callback?.({ ok: true });
    });

    socket.on("call:reject", (data) => {
      const call = activeCalls.get(String(data?.callId || ""));

      if (!call || call.calleeId !== userId) return;

      io.to(`user:${call.callerId}`).emit("call:rejected", {
        callId: call.callId
      });

      activeCalls.delete(call.callId);
    });

    socket.on("call:ice", (data) => {
      const call = activeCalls.get(String(data?.callId || ""));

      if (!call || !data?.candidate) return;

      const isParticipant =
        call.callerId === userId || call.calleeId === userId;

      if (!isParticipant) return;

      const otherUserId =
        call.callerId === userId ? call.calleeId : call.callerId;

      io.to(`user:${otherUserId}`).emit("call:ice", {
        callId: call.callId,
        candidate: data.candidate
      });
    });

    socket.on("call:end", (data) => {
      const call = activeCalls.get(String(data?.callId || ""));

      if (!call) return;

      if (call.callerId !== userId && call.calleeId !== userId) return;

      const otherUserId =
        call.callerId === userId ? call.calleeId : call.callerId;

      io.to(`user:${otherUserId}`).emit("call:ended", {
        callId: call.callId
      });

      activeCalls.delete(call.callId);
    });

    socket.on("disconnect", async () => {
      stopTyping();
      console.log("Socket disconnected:", socket.id);

      const active = onlineUsers.get(userId);
      if (!active) return;

      active.delete(socket.id);

      if (active.size === 0) {
        onlineUsers.delete(userId);

        try {
          const lastSeen = new Date();

          await User.updateOne(
            { _id: userId },
            { $set: { lastSeen } }
          );

          io.emit("user-status", {
            userId,
            online: false,
            lastSeen: lastSeen.toISOString(),
          });
        } catch (err) {
          console.error("Could not update last seen:", err.message);
        }
      }
    });
  });

  return io;
};
