const Notification = require("../Model/Notification");

async function createUserNotification({ userId, type, title, message, applicationId }) {
  if (!userId) return null;

  try {
    return await Notification.create({
      userId,
      type,
      title,
      message,
      metadata: applicationId ? { applicationId } : {},
    });
  } catch (error) {
    // Notifications are best-effort and must not interrupt application workflows.
    console.error("Unable to create in-app notification:", error.message);
    return null;
  }
}

module.exports = { createUserNotification };
