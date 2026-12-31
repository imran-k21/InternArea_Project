const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Notification = require("../Model/Notification");
const { requireUser } = require("../Middleware/auth");

// Always scope notification queries to the authenticated Firebase UID.
router.get("/", requireUser, async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 50);
    const notifications = await Notification.find({ userId: req.user.uid })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json(notifications);
  } catch (error) {
    console.error("Unable to load notifications:", error);
    return res.status(500).json({ error: "Unable to load notifications" });
  }
});

router.get("/unread-count", requireUser, async (req, res) => {
  try {
    const count = await Notification.countDocuments({
      userId: req.user.uid,
      isRead: false,
    });
    return res.status(200).json({ count });
  } catch (error) {
    console.error("Unable to count unread notifications:", error);
    return res.status(500).json({ error: "Unable to count unread notifications" });
  }
});

router.patch("/read-all", requireUser, async (req, res) => {
  try {
    await Notification.updateMany(
      { userId: req.user.uid, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Unable to mark notifications as read:", error);
    return res.status(500).json({ error: "Unable to mark notifications as read" });
  }
});

router.delete("/:id", requireUser, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Invalid notification ID" });
    const deleted = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user.uid });
    if (!deleted) return res.status(404).json({ error: "Notification not found" });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Unable to dismiss notification:", error);
    return res.status(500).json({ error: "Unable to dismiss notification" });
  }
});

router.patch("/:id/read", requireUser, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid notification ID" });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.uid },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ error: "Notification not found" });
    }

    return res.status(200).json(notification);
  } catch (error) {
    console.error("Unable to mark notification as read:", error);
    return res.status(500).json({ error: "Unable to mark notification as read" });
  }
});

module.exports = router;
