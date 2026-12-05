const express = require("express");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");

const router = express.Router();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
  },
});

function kindFromMime(mime = "") {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return "file";
}

router.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: "No file received",
    });
  }

  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    return res.status(500).json({
      error: "Cloudinary configuration is incomplete",
    });
  }

  const stream = cloudinary.uploader.upload_stream(
    {
      folder: "chati",
      resource_type: "auto",
    },
    (err, result) => {
      if (err) {
        console.error("Cloudinary upload error:", err.message);

        if (!res.headersSent) {
          return res.status(502).json({
            error: "Upload failed: " + err.message,
          });
        }
        return;
      }

      if (!result || !result.secure_url) {
        return res.status(502).json({
          error: "Cloudinary did not return a file URL",
        });
      }

      return res.status(201).json({
        url: result.secure_url,
        publicId: result.public_id,
        kind: kindFromMime(req.file.mimetype),
        name: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype,
      });
    }
  );

  stream.end(req.file.buffer);
});

// Handle Multer errors
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        error: "File too large (max 25 MB)",
      });
    }

    return res.status(400).json({
      error: err.message,
    });
  }

  console.error("Media route error:", err);

  if (!res.headersSent) {
    return res.status(500).json({
      error: "Media upload failed",
    });
  }

  next(err);
});

module.exports = router;
