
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
    const rawPhone = String(req.body?.phoneNumber || "").trim();
    const digits = rawPhone.replace(/[\s()-]/g, "");

    // Phone is optional when the user is only updating resume/profile details.
    if (digits && !/^(?:\+91)?[6-9]\d{9}$/.test(digits)) {
      return res.status(400).json({ error: "Enter a valid 10-digit Indian mobile number." });
    }
    const phoneNumber = !digits ? "" : (digits.startsWith("+91") ? digits : `+91${digits}`);

    const profile = await UserProfile.findOneAndUpdate(
      { uid: req.user.uid },
      {
        $set: {
          name: req.user.name || "",
          email: req.user.email || "",
          phoneNumber,
          resumeUrl: String(req.body?.resumeUrl || "").trim(),
          resumeName: String(req.body?.resumeName || "").trim(),
          skills: Array.isArray(req.body?.skills) ? req.body.skills.map((skill) => String(skill).trim()).filter(Boolean).slice(0, 40) : [],
          education: String(req.body?.education || "").trim(),
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      message: "Mobile number updated successfully",
      profile,
    });
  } catch (error) {
    console.error("Unable to update user profile:", error);
    return res.status(500).json({ error: "Unable to update mobile number" });
  }
});

module.exports = router;
