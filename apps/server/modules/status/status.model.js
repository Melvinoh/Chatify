const mongoose = require("mongoose");

const statusSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ["text", "image", "video"],
    required: true
  },
  text: {
    type: String,
    default: "",
    maxlength: 700
  },
  mediaUrl: {
    type: String,
    default: ""
  },
  fileName: {
    type: String,
    default: ""
  },
  viewers: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    viewedAt: {
      type: Date,
      default: Date.now
    }
  }],
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    index: { expires: 0 }
  }
}, { timestamps: true });

statusSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Status", statusSchema);
