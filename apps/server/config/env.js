const path = require("path");
const dotenv = require("dotenv");

dotenv.config({
  path: path.resolve(__dirname, "../.env")
});

  process.env.CLERK_PUBLISHABLE_KEY =
  process.env.CLERK_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

module.exports = {
  port: process.env.PORT || 5000,
  clientOrigins: (process.env.CLIENT_ORIGINS || "")
    .split(",")
    .filter(Boolean),
};
