const { Router } = require("express");
const currentUser = require("../../middleware/currentUser");

const router = Router();

router.get("/me", currentUser, (req, res) => {
  res.json({
    id: String(req.user._id),
    email: req.user.email || null,
    name: req.user.name || null,
    phone: req.user.phone || "",
    about: req.user.about || "chati is the best i have seen",
    avatar: req.user.avatar || null,
  });
});

module.exports = router;
