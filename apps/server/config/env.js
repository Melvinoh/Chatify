require("dotenv").config();

module.exports = {
  port: process.env.PORT || 5000,
  clientOrigins: (process.env.CLIENT_ORIGINS || "").split(",").filter(Boolean),
};