
const express = require("express");
const router = express.Router();

const UserProfile = require("../Model/UserProfile");
const { requireUser } = require("../Middleware/auth");

// Get the logged-in user's profile
router.get("/me", requireUser, async (req, res) => {
  try {
    const profile = await UserProfile.findOneAndUpdate(
      { uid: req.user.uid },
      {
        $set: {
          name: req.user.name || "",
          email: req.user.email || "",
        },
        $setOnInsert: {
          phoneNumber: "",
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json(profile);
  } catch (error) {
    console.error("Unable to fetch user profile:", error);
    return res.status(500).json({ error: "Unable to fetch profile" });
  }
});

// Update the logged-in user's profile, including resume URL and career details.
router.put("/me", requireUser, async (req, res) => {
  try {
    const hasPhoneNumber = Object.prototype.hasOwnProperty.call(req.body || {}, "phoneNumber");
    const rawPhone = String(req.body?.phoneNumber || "").trim();
    const digits = rawPhone.replace(/[\\s()-]/g, "");

    if (hasPhoneNumber && digits && !/^(?:\\+91)?[6-9]\\d{9}$/.test(digits)) {
      return res.status(400).json({ error: "Enter a valid 10-digit Indian mobile number." });
    }
    const phoneNumber = !digits ? "" : (digits.startsWith("+91") ? digits : `+91${digits}`);
    const updates = {
      name: req.user.name || "",
      email: req.user.email || "",
    };
    if (Object.prototype.hasOwnProperty.call(req.body || {}, "resumeUrl")) updates.resumeUrl = String(req.body.resumeUrl || "").trim();
    if (Object.prototype.hasOwnProperty.call(req.body || {}, "resumeName")) updates.resumeName = String(req.body.resumeName || "").trim();
    if (Object.prototype.hasOwnProperty.call(req.body || {}, "skills")) updates.skills = Array.isArray(req.body.skills) ? req.body.skills.map((skill) => String(skill).trim()).filter(Boolean).slice(0, 40) : [];
    if (Object.prototype.hasOwnProperty.call(req.body || {}, "education")) updates.education = String(req.body.education || "").trim();
    if (hasPhoneNumber) updates.phoneNumber = phoneNumber;

    const profile = await UserProfile.findOneAndUpdate(
      { uid: req.user.uid },
      { $set: updates, $setOnInsert: { phoneNumber: "" } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      message: "Profile updated successfully",
      profile,
    });
  } catch (error) {
    console.error("Unable to update user profile:", error);
    return res.status(500).json({ error: "Unable to update profile" });
  }
});

module.exports = router;
