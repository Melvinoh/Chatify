const { Router } = require("express");
const mongoose = require("mongoose");
const Chat = require("../chats/chat.model");
const Message = require("../messages/message.model");
const User = require("../users/user.model");

const router = Router();
const person = "name email avatar";
const MAX_MEMBERS = 256;

const isId = (v) => mongoose.isValidObjectId(v);
const same = (a, b) => String(a) === String(b);

// Send a socket event to each user's personal room
function notify(req, userIds, event, payload) {
  const io = req.app.get("io");
  if (!io) return;
  for (const id of userIds) io.to(`user:${id}`).emit(event, payload);
}

// Take a user's sockets out of the group's live room
function kickFromRoom(req, userId, chatId) {
  const io = req.app.get("io");
  if (io) io.in(`user:${userId}`).socketsLeave(`chat:${chatId}`);
}

async function loadGroup(req, res, adminOnly = false) {
  if (!isId(req.params.id)) {
    res.status(400).json({ error: "Invalid group id" });
    return null;
  }
  const chat = await Chat.findOne({
    _id: req.params.id,
    isGroup: true,
    members: req.user._id,
  });
  if (!chat) {
    console.log("GROUP 404 | id:", req.params.id, "| me:", String(req.user._id), "| exists:", !!raw, "| isGroup:", raw && raw.isGroup, "| members:", raw && raw.members.map(String));
    const raw = await Chat.findById(req.params.id).select("isGroup members");
    console.log("GROUP 404 | id:", req.params.id, "| me:", String(req.user._id), "| exists:", !!raw, "| isGroup:", raw && raw.isGroup, "| members:", raw && raw.members.map(String));
    res.status(404).json({ error: "Group not found" });
    return null;
  }
  if (adminOnly && !chat.admins.some((a) => same(a, req.user._id))) {
    res.status(403).json({ error: "Only group admins can do this" });
    return null;
  }
  return chat;
}

function present(chatId) {
  return Chat.findById(chatId)
    .populate("members", person)
    .populate("admins", person)
    .populate({ path: "lastMessage", select: "text type sender createdAt" });
}

function cleanIds(raw, exclude = []) {
  const list = Array.isArray(raw) ? raw.map(String) : [];
  return [...new Set(list)].filter(
    (id) => isId(id) && !exclude.some((e) => same(e, id))
  );
}

// Create a group
router.post("/", async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim().slice(0, 60);
    if (!name) return res.status(400).json({ error: "Group name is required" });

    const ids = cleanIds(req.body.memberIds, [req.user._id]);
    if (ids.length < 1) {
      return res.status(400).json({ error: "Add at least one other member" });
    }
    if (ids.length + 1 > MAX_MEMBERS) {
      return res.status(400).json({ error: `A group can have at most ${MAX_MEMBERS} members` });
    }

    const found = await User.find({ _id: { $in: ids } }).select("_id");
    if (found.length !== ids.length) {
      return res.status(404).json({ error: "One or more users were not found" });
    }

    const chat = await Chat.create({
      isGroup: true,
      name,
      members: [req.user._id, ...found.map((u) => u._id)],
      admins: [req.user._id],
      createdBy: req.user._id,
    });

    const full = await present(chat._id);
    notify(req, full.members.map((m) => m._id), "group:created", full);
    res.status(201).json(full);
  } catch (err) {
    next(err);
  }
});

// Group details
router.get("/:id", async (req, res, next) => {
  try {
    const chat = await loadGroup(req, res);
    if (!chat) return;
    res.json(await present(chat._id));
  } catch (err) {
    next(err);
  }
});

// Rename the group or change its picture (admins only)
router.patch("/:id", async (req, res, next) => {
  try {
    const chat = await loadGroup(req, res, true);
    if (!chat) return;

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim().slice(0, 60);
      if (!name) return res.status(400).json({ error: "Group name cannot be empty" });
      chat.name = name;
    }

    if (req.body.avatar !== undefined) {
      const avatar = String(req.body.avatar).trim();
      const allowed = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`;
      if (avatar && !avatar.startsWith(allowed)) {
        return res.status(400).json({ error: "Invalid avatar URL" });
      }
      chat.avatar = avatar;
    }

    await chat.save();
    const full = await present(chat._id);
    notify(req, full.members.map((m) => m._id), "group:updated", full);
    res.json(full);
  } catch (err) {
    next(err);
  }
});

// Add members (admins only)
router.post("/:id/members", async (req, res, next) => {
  try {
    const chat = await loadGroup(req, res, true);
    if (!chat) return;

    const ids = cleanIds(req.body.memberIds, chat.members);
    if (ids.length < 1) {
      return res.status(400).json({ error: "No new members to add" });
    }
    if (chat.members.length + ids.length > MAX_MEMBERS) {
      return res.status(400).json({ error: `A group can have at most ${MAX_MEMBERS} members` });
    }

    const found = await User.find({ _id: { $in: ids } }).select("_id");
    if (found.length !== ids.length) {
      return res.status(404).json({ error: "One or more users were not found" });
    }

    chat.members.push(...found.map((u) => u._id));
    await chat.save();

    const full = await present(chat._id);
    notify(req, full.members.map((m) => m._id), "group:updated", full);
    res.json(full);
  } catch (err) {
    next(err);
  }
});

// Make a member an admin (admins only)
router.post("/:id/admins/:userId", async (req, res, next) => {
  try {
    const chat = await loadGroup(req, res, true);
    if (!chat) return;

    const { userId } = req.params;
    if (!chat.members.some((m) => same(m, userId))) {
      return res.status(404).json({ error: "That user is not in this group" });
    }
    if (!chat.admins.some((a) => same(a, userId))) {
      chat.admins.push(userId);
      await chat.save();
    }

    const full = await present(chat._id);
    notify(req, full.members.map((m) => m._id), "group:updated", full);
    res.json(full);
  } catch (err) {
    next(err);
  }
});

// Remove a member (admins only)
router.delete("/:id/members/:userId", async (req, res, next) => {
  try {
    const chat = await loadGroup(req, res, true);
    if (!chat) return;

    const { userId } = req.params;
    if (same(userId, req.user._id)) {
      return res.status(400).json({ error: "Use the leave option to leave a group" });
    }
    if (!chat.members.some((m) => same(m, userId))) {
      return res.status(404).json({ error: "That user is not in this group" });
    }

    chat.members = chat.members.filter((m) => !same(m, userId));
    chat.admins = chat.admins.filter((a) => !same(a, userId));
    await chat.save();

    kickFromRoom(req, userId, chat._id);
    notify(req, [userId], "group:removed", { chatId: String(chat._id) });

    const full = await present(chat._id);
    notify(req, full.members.map((m) => m._id), "group:updated", full);
    res.json(full);
  } catch (err) {
    next(err);
  }
});

// Leave the group
router.post("/:id/leave", async (req, res, next) => {
  try {
    const chat = await loadGroup(req, res);
    if (!chat) return;

    chat.members = chat.members.filter((m) => !same(m, req.user._id));
    chat.admins = chat.admins.filter((a) => !same(a, req.user._id));

    kickFromRoom(req, req.user._id, chat._id);
    notify(req, [req.user._id], "group:removed", { chatId: String(chat._id) });

    // Last person left: delete the group and its messages
    if (chat.members.length === 0) {
      await Message.deleteMany({ chat: chat._id });
      await Chat.deleteOne({ _id: chat._id });
      return res.json({ ok: true });
    }

    // Nobody is admin any more: promote the longest-standing member
    if (chat.admins.length === 0) chat.admins.push(chat.members[0]);

    await chat.save();

    const full = await present(chat._id);
    notify(req, full.members.map((m) => m._id), "group:updated", full);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;