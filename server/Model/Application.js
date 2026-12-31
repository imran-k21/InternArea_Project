const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema({
  company: { type: String, required: true },
  category: { type: String, default: "" },
  coverLetter: { type: String, required: true },
  createAt: { type: Date, default: Date.now },
  Application: mongoose.Schema.Types.Mixed,
  listingId: { type: mongoose.Schema.Types.ObjectId, refPath: "listingModel" },
  listingModel: { type: String, enum: ["Job", "Internship"] },
  userId: { type: String, index: true },
  user: { type: mongoose.Schema.Types.Mixed, required: true },
  status: {
    type: String,
    enum: ["pending", "under_review", "shortlisted", "assessment", "interview", "selected", "accepted", "rejected"],
    default: "pending",
  },
  interview: {
    scheduledAt: { type: Date, default: null },
    mode: { type: String, enum: ["online", "onsite"], default: "online" },
    meetingLink: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  candidateDetails: {
    availability: { type: String, default: "" },
    noticePeriod: { type: String, default: "" },
    resumeUrl: { type: String, default: "" },
    resumeName: { type: String, default: "" },
    skills: { type: [String], default: [] },
    education: { type: String, default: "" },
  },
  stageDetails: { type: mongoose.Schema.Types.Mixed, default: {} },
});

module.exports = mongoose.models.Application || mongoose.model("Application", applicationSchema);
