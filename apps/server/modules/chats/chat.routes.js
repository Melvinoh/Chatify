const { Router } = require("express");
const mongoose = require("mongoose");
const Chat = require("./chat.model");
const Message = require("../messages/message.model");
const ChatRead = require("./chat-read.model");
const User = require("../users/user.model");

const router = Router();
const person = "name email avatar";

// List my chats
router.get("/", async (req, res, next) => {
  try {
    const chats = await Chat.find({ members: req.user._id })
      .populate("members", person)
      .populate({ path: "lastMessage", select: "text type sender createdAt" })
      .sort({ updatedAt: -1 });
    const chatsWithUnread = await Promise.all(
      chats.map(async (chat) => {
        const readState = await ChatRead.findOne({
          chat: chat._id,
          user: req.user._id,
        }).lean();

        const lastReadAt = readState?.lastReadAt || new Date(0);

        const unreadCount = await Message.countDocuments({
          chat: chat._id,
          sender: { $ne: req.user._id },
          createdAt: { $gt: lastReadAt },
        });

        return {
          ...chat.toObject(),
          unreadCount,
        };
      })
    );

    res.json(chatsWithUnread);
  } catch (err) {
    next(err);
  }
});

// Start (or open) a one-to-one chat
router.post("/", async (req, res, next) => {
  try {
    const { userId } = req.body;
    if (!mongoose.isValidObjectId(userId)) return res.status(400).json({ error: "Invalid userId" });
    if (String(userId) === String(req.user._id)) return res.status(400).json({ error: "Cannot chat with yourself" });
    const other = await User.findById(userId);
    if (!other) return res.status(404).json({ error: "User not found" });

    let chat = await Chat.findOne({
      isGroup: false,
      members: { $all: [req.user._id, other._id], $size: 2 },
    });
    if (!chat) chat = await Chat.create({ members: [req.user._id, other._id] });
    chat = await chat.populate("members", person);
    res.json(chat);
  } catch (err) {
    next(err);
  }
});

async function getMyChat(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "Invalid chat id" });
    return null;
  }
  const chat = await Chat.findOne({ _id: req.params.id, members: req.user._id });
  if (!chat) res.status(404).json({ error: "Chat not found" });
  return chat;
}

// Load messages
router.get("/:id/messages", async (req, res, next) => {
  try {
    const chat = await getMyChat(req, res);
    if (!chat) return;
    const messages = await Message.find({ chat: chat._id })
      .populate("sender", "name avatar")
      .sort({ createdAt: 1 })
      .limit(200);

    // Loading a conversation marks its incoming messages as read.
    await ChatRead.updateOne(
      { chat: chat._id, user: req.user._id },
      { $set: { lastReadAt: new Date() } },
      { upsert: true }
    );

    res.json(messages);
  } catch (err) {
    next(err);
  }
});

// Send a message (text or media)
const MESSAGE_TYPES = ["text", "image", "video", "audio", "file"];

router.post("/:id/messages", async (req, res, next) => {
  try {
    const chat = await getMyChat(req, res);
    if (!chat) return;

    const text = String(req.body.text || "").trim();
    const type = MESSAGE_TYPES.includes(req.body.type) ? req.body.type : "text";
    const mediaUrl = String(req.body.mediaUrl || "").trim();
    const fileName = String(req.body.fileName || "").slice(0, 200);
    const fileSize = Number(req.body.fileSize) || 0;

     if (type === "text") {
      if (!text) return res.status(400).json({ error: "Message is empty" });
    } else {
      // Only accept files uploaded to your own Cloudinary account
      const allowed = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`;
      if (!mediaUrl.startsWith(allowed)) {
        return res.status(400).json({ error: "Invalid media URL" });
      }
    }

    let message = await Message.create({
      chat: chat._id,
      sender: req.user._id,
      text,
      type,
      mediaUrl: type === "text" ? "" : mediaUrl,
      fileName,
      fileSize,
    });

    chat.lastMessage = message._id;
    await chat.save();
    message = await message.populate("sender", "name avatar");

    const io = req.app.get("io");
    if (io) {
      io.to(`chat:${chat._id}`).emit("new-message", {
        chatId: String(chat._id),
        message,
      });

      // Notify every other member, including users outside the chat room.
      for (const memberId of chat.members) {
        const recipientId = String(memberId);
        if (recipientId === String(req.user._id)) continue;

        io.to(`user:${recipientId}`).emit("chat-notification", {
          chatId: String(chat._id),
          messageId: String(message._id),
        });
      }
    }

    res.status(201).json(message);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
