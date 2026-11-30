const { getAuth, clerkClient } = require("@clerk/express");
const User = require("../modules/users/user.model");

module.exports = async function currentUser(req, res, next) {
  try {
    const { userId } = getAuth(req);
    if (!userId) return res.status(401).json({ error: "Not signed in" });

    let user = await User.findOne({ clerkId: userId });
    if (!user) {
      const cu = await clerkClient.users.getUser(userId);
      user = await User.create({
        clerkId: userId,
        email: cu.emailAddresses[0]?.emailAddress || "",
        name: [cu.firstName, cu.lastName].filter(Boolean).join(" "),
        avatar: cu.imageUrl || "",
      });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};