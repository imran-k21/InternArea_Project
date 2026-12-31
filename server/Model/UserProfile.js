
const mongoose = require("mongoose");

const userProfileSchema = new mongoose.Schema(
  {
    uid: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      default: "",
      trim: true,
    },
    email: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },
    phoneNumber: { type: String, default: "", trim: true },
    resumeUrl: { type: String, default: "", trim: true },
    resumeName: { type: String, default: "", trim: true },
    skills: { type: [String], default: [] },
    education: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.UserProfile ||
  mongoose.model("UserProfile", userProfileSchema);
