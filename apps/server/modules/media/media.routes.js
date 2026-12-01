const express = require("express");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");

const router = express.Router();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Keep the file in memory, max 25 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

function kindFromMime(mime = "") {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return "file";
}

router.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file received" });
  }

  const stream = cloudinary.uploader.upload_stream(
    { folder: "chati", resource_type: "auto" },
    (err, result) => {
      if (err) {
        console.error("Cloudinary error:", err.message);
        return res.status(500).json({ error: "Upload failed" });
      }
      res.json({
        url: result.secure_url,
        publicId: result.public_id,
        kind: kindFromMime(req.file.mimetype),
        name: req.file.originalname,
        size: req.file.size,
      });
    }
  );

  stream.end(req.file.buffer);
});

// Handle multer errors (e.g. file too large)
router.use((err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "File too large (max 25 MB)" });
  }
  next(err);
});

module.exports = router;