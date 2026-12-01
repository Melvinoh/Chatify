require("dotenv").config({ path: __dirname + "/.env" });
const { v2: cloudinary } = require("cloudinary");
const n = process.env.CLOUDINARY_CLOUD_NAME || "";
const k = process.env.CLOUDINARY_API_KEY || "";
const s = process.env.CLOUDINARY_API_SECRET || "";
console.log("lengths -> name:", n.length, "key:", k.length, "secret:", s.length);
cloudinary.config({ cloud_name: n.trim(), api_key: k.trim(), api_secret: s.trim() });
cloudinary.api.ping()
  .then((r) => console.log("PING:", r.status))
  .catch((e) => console.log("PING FAILED:", (e.error && e.error.message) || e.message || e));
