const { Router } = require("express");
const User = require("./user.model");

const router = Router();

// Search by name, email, or phone number
router.get("/search", async (req, res, next) => {
  try {
    const q = String(req.query.q || req.query.email || "").trim();

    if (q.length < 3) return res.json([]);

    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(safe, "i");

    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        { name: pattern },
        { email: pattern },
       // { phone: pattern }
      ]
    })
      .select("name email avatar about")
      .limit(10);

    res.json(users);
  } catch (err) {
    next(err);
  }
});

// Update profile information
router.put("/profile", async (req, res, next) => {
  try {
    const updates = {};
    const body = req.body || {};

    if (Object.prototype.hasOwnProperty.call(body, "avatar")) {
      const avatar = body.avatar;

      if (typeof avatar !== "string") {
        return res.status(400).json({ error: "Invalid image" });
      }

      if (
        avatar !== "" &&
        !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(avatar)
      ) {
        return res.status(400).json({ error: "Invalid image format" });
      }

      if (avatar.length > 900000) {
        return res.status(413).json({ error: "Image is too large" });
      }

      updates.avatar = avatar;
    }

    if (Object.prototype.hasOwnProperty.call(body, "name")) {
      if (typeof body.name !== "string" || body.name.trim().length > 60) {
        return res.status(400).json({ error: "Invalid name" });
      }
      updates.name = body.name.trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, "phone")) {
      if (typeof body.phone !== "string" || body.phone.length > 30) {
        return res.status(400).json({ error: "Invalid phone number" });
      }
      updates.phone = body.phone.trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, "about")) {
      if (typeof body.about !== "string" || body.about.length > 160) {
        return res.status(400).json({ error: "About must be 160 characters or less" });
      }
      updates.about = body.about.trim();
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ error: "No profile changes provided" });
    }

    Object.assign(req.user, updates);
    await req.user.save();

    res.json({
      message: "Profile updated successfully",
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      about: req.user.about,
      avatar: req.user.avatar
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
