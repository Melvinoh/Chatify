const express = require("express");
const mongoose = require("mongoose");
const Status = require("./status.model");
const Chat = require("../chats/chat.model");

const router = express.Router();

// Return statuses from the signed-in user and their chat contacts.
router.get("/", async (req, res, next) => {
  try {
    const chats = await Chat.find({
      members: req.user._id
    }).select("members");

    const allowed = new Set([String(req.user._id)]);

    chats.forEach(chat => {
      chat.members.forEach(member => allowed.add(String(member)));
    });

    const statuses = await Status.find({
      user: { $in: [...allowed] },
      expiresAt: { $gt: new Date() }
    })
      .populate("user", "name email avatar")
      .populate("viewers.user", "name email")
      .sort({ createdAt: 1 });

    res.json(statuses);
  } catch (err) {
    next(err);
  }
});

// Create a text, image, or video status.
router.post("/", async (req, res, next) => {
  try {
    const { type, text, mediaUrl, fileName } = req.body;

    if (!["text", "image", "video"].includes(type)) {
      return res.status(400).json({ error: "Invalid status type" });
    }

    if (type === "text" && !String(text || "").trim()) {
      return res.status(400).json({ error: "Write something first" });
    }

    if (type !== "text") {
      if (!mediaUrl || !/^https?:\/\//i.test(mediaUrl)) {
        return res.status(400).json({ error: "A valid media URL is required" });
      }
    }

    const status = await Status.create({
      user: req.user._id,
      type,
      text: String(text || "").trim().slice(0, 700),
      mediaUrl: type === "text" ? "" : mediaUrl,
      fileName: String(fileName || "").slice(0, 200),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });

    const result = await status.populate("user", "name email avatar");
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// Mark a contact's status as viewed.
router.post("/:id/view", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid status ID" });
    }

    const status = await Status.findOne({
      _id: req.params.id,
      expiresAt: { $gt: new Date() }
    });

    if (!status) {
      return res.status(404).json({ error: "Status not found or expired" });
    }

    if (String(status.user) === String(req.user._id)) {
      return res.json({ success: true, ownStatus: true });
    }

    const alreadyViewed = status.viewers.some(
      item => String(item.user) === String(req.user._id)
    );

    if (!alreadyViewed) {
      status.viewers.push({
        user: req.user._id,
        viewedAt: new Date()
      });
      await status.save();
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Delete one of your own statuses.
router.delete("/:id", async (req, res, next) => {
  try {
    const status = await Status.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!status) {
      return res.status(404).json({ error: "Status not found" });
    }

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
