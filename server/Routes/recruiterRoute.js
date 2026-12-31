const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Recruiter = require("../Model/Recruiter");
const Job = require("../Model/Jobs");
const Internship = require("../Model/Internship");
const Application = require("../Model/Application");
const UserProfile = require("../Model/UserProfile");
const { createUserNotification } = require("../Services/notificationService");
const { sendApplicationStatusEmail } = require("../Services/emailService");
const { requireUser, requireAdmin, requireRecruiter } = require("../Middleware/auth");

const clean = (value) => String(value || "").trim();

router.post("/register", requireUser, async (req, res) => {
  try {
    const body = req.body || {};
    const companyName = clean(body.companyName);
    const name = clean(body.name || req.user.name || req.user.email);
    const email = clean(req.user.email || body.email).toLowerCase();

    if (!companyName || !name || !email) {
      return res.status(400).json({ error: "Your name, email and company name are required." });
    }

    const existing = await Recruiter.findOne({ uid: req.user.uid });
    if (existing?.verificationStatus === "verified") {
      return res.status(200).json({ recruiter: existing, message: "Your recruiter account is already verified." });
    }

    const recruiter = await Recruiter.findOneAndUpdate(
      { uid: req.user.uid },
      {
        $set: {
          name,
          email,
          companyName,
          website: clean(body.website),
          industry: clean(body.industry),
          companySize: clean(body.companySize),
          location: clean(body.location),
          description: clean(body.description),
          verificationStatus: "pending",
          verificationNote: "",
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return res.status(201).json({
      recruiter,
      message: "Company profile submitted. An administrator must verify it before you can publish opportunities.",
    });
  } catch (error) {
    console.error("Unable to submit recruiter profile:", error);
    return res.status(500).json({ error: "Unable to submit company profile." });
  }
});

router.get("/me", requireUser, async (req, res) => {
  try {
    const recruiter = await Recruiter.findOne({ uid: req.user.uid }).lean();
    return res.status(200).json(recruiter);
  } catch (error) {
    return res.status(500).json({ error: "Unable to load recruiter profile." });
  }
});

router.get("/dashboard", requireRecruiter, async (req, res) => {
  try {
    const [jobs, internships] = await Promise.all([
      Job.find({ postedByUid: req.user.uid }).sort({ createAt: -1 }).lean(),
      Internship.find({ postedByUid: req.user.uid }).sort({ createAt: -1 }).lean(),
    ]);
    const listingIds = [...jobs, ...internships].map((listing) => listing._id);
    const applications = await Application.find({ listingId: { $in: listingIds } })
      .sort({ createAt: -1 }).lean();

    const statusCounts = applications.reduce((counts, item) => {
      const key = item.status || "pending";
      counts[key] = (counts[key] || 0) + 1;
      return counts;
    }, {});
    return res.status(200).json({
      recruiter: req.recruiter,
      listings: [
        ...jobs.map((item) => ({ ...item, listingType: "job" })),
        ...internships.map((item) => ({ ...item, listingType: "internship" })),
      ].sort((a, b) => new Date(b.createAt) - new Date(a.createAt)),
      applicationCount: applications.length,
      pendingCount: applications.filter((item) => ["pending", "under_review"].includes(item.status)).length,
      shortlistedCount: statusCounts.shortlisted || 0,
      interviewCount: statusCounts.interview || 0,
      selectedCount: statusCounts.selected || 0,
      rejectedCount: statusCounts.rejected || 0,
      statusCounts,
    });
  } catch (error) {
    console.error("Unable to load recruiter dashboard:", error);
    return res.status(500).json({ error: "Unable to load recruiter dashboard." });
  }
});

router.post("/listings", requireRecruiter, async (req, res) => {
  try {
    const body = req.body || {};
    const type = clean(body.listingType).toLowerCase();
    const title = clean(body.title);
    if (!["job", "internship"].includes(type) || !title) {
      return res.status(400).json({ error: "Choose a listing type and enter a title." });
    }

    const common = {
      title,
      company: req.recruiter.companyName,
      location: clean(body.location || req.recruiter.location),
      category: clean(body.category),
      aboutCompany: req.recruiter.description,
      Whocanapply: clean(body.whoCanApply),
      perks: Array.isArray(body.perks) ? body.perks : clean(body.perks).split(",").map((x) => x.trim()).filter(Boolean),
      numberOfopning: clean(body.openings),
      AdditionalInfo: clean(body.additionalInfo),
      StartDate: clean(body.startDate),
      postedByUid: req.user.uid,
      recruiterId: req.recruiter._id,
      listingStatus: "active",
    };

    let listing;
    if (type === "job") {
      listing = await Job.create({
        ...common,
        Experience: clean(body.experience),
        aboutJob: clean(body.description),
        CTC: clean(body.compensation),
      });
    } else {
      listing = await Internship.create({
        ...common,
        Duration: clean(body.duration),
        aboutInternship: clean(body.description),
        stipend: clean(body.compensation),
      });
    }

    return res.status(201).json({ listing, message: "Opportunity published successfully." });
  } catch (error) {
    console.error("Unable to create recruiter listing:", error);
    return res.status(500).json({ error: "Unable to publish opportunity." });
  }
});

router.patch("/listings/:id", requireRecruiter, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Invalid listing ID." });
  try {
    const body = req.body || {};
    const update = {
      title: clean(body.title), location: clean(body.location), category: clean(body.category),
      Whocanapply: clean(body.whoCanApply),
      perks: Array.isArray(body.perks) ? body.perks : clean(body.perks).split(",").map((x) => x.trim()).filter(Boolean),
      numberOfopning: clean(body.openings), AdditionalInfo: clean(body.additionalInfo), StartDate: clean(body.startDate),
    };
    if (!update.title) return res.status(400).json({ error: "Opportunity title is required." });
    const filter = { _id: req.params.id, postedByUid: req.user.uid };
    let listing = await Job.findOne(filter);
    if (listing) {
      Object.assign(listing, update, { Experience: clean(body.experience), aboutJob: clean(body.description), CTC: clean(body.compensation) });
      await listing.save();
    } else {
      listing = await Internship.findOne(filter);
      if (!listing) return res.status(404).json({ error: "Opportunity not found." });
      Object.assign(listing, update, { Duration: clean(body.duration), aboutInternship: clean(body.description), stipend: clean(body.compensation) });
      await listing.save();
    }
    return res.status(200).json({ listing, message: "Opportunity updated successfully." });
  } catch (error) {
    console.error("Unable to edit recruiter listing:", error);
    return res.status(500).json({ error: "Unable to update opportunity." });
  }
});

router.get("/company/:id", async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Invalid company profile." });
  try {
    const recruiter = await Recruiter.findOne({ _id: req.params.id, verificationStatus: "verified" })
      .select("companyName website industry companySize location description verifiedAt").lean();
    if (!recruiter) return res.status(404).json({ error: "Verified company profile not found." });
    const [jobs, internships] = await Promise.all([
      Job.find({ recruiterId: recruiter._id, listingStatus: { $ne: "closed" } }).sort({ createAt: -1 }).lean(),
      Internship.find({ recruiterId: recruiter._id, listingStatus: { $ne: "closed" } }).sort({ createAt: -1 }).lean(),
    ]);
    return res.status(200).json({
      company: recruiter,
      opportunities: [
        ...jobs.map((item) => ({ ...item, listingType: "job" })),
        ...internships.map((item) => ({ ...item, listingType: "internship" })),
      ].sort((a, b) => new Date(b.createAt) - new Date(a.createAt)),
    });
  } catch (error) {
    console.error("Unable to load public company profile:", error);
    return res.status(500).json({ error: "Unable to load company profile." });
  }
});

router.patch("/listings/:id/status", requireRecruiter, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: "Invalid listing ID." });
  }
  const status = clean(req.body?.status).toLowerCase();
  if (!["active", "closed"].includes(status)) {
    return res.status(400).json({ error: "Listing status must be active or closed." });
  }
  try {
    const filter = { _id: req.params.id, postedByUid: req.user.uid };
    const [job, internship] = await Promise.all([
      Job.findOneAndUpdate(filter, { $set: { listingStatus: status } }, { new: true }),
      Internship.findOneAndUpdate(filter, { $set: { listingStatus: status } }, { new: true }),
    ]);
    const listing = job || internship;
    if (!listing) return res.status(404).json({ error: "Opportunity not found." });
    return res.status(200).json(listing);
  } catch (error) {
    return res.status(500).json({ error: "Unable to update opportunity." });
  }
});

router.get("/listings/:id/applications", requireRecruiter, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: "Invalid listing ID." });
  }
  try {
    const filter = { _id: req.params.id, postedByUid: req.user.uid };
    const [job, internship] = await Promise.all([
      Job.findOne(filter).select("_id").lean(),
      Internship.findOne(filter).select("_id").lean(),
    ]);
    if (!job && !internship) return res.status(404).json({ error: "Opportunity not found." });

    const applications = await Application.find({ listingId: req.params.id }).sort({ createAt: -1 }).lean();
    const profiles = await UserProfile.find({ uid: { $in: applications.map((item) => item.userId).filter(Boolean) } }).lean();
    const profileByUid = new Map(profiles.map((profile) => [profile.uid, profile]));
    return res.status(200).json(applications.map((application) => {
      const profile = profileByUid.get(application.userId);
      return {
        ...application,
        candidateDetails: {
          ...(application.candidateDetails || {}),
          resumeUrl: application.candidateDetails?.resumeUrl || profile?.resumeUrl || "",
          resumeName: application.candidateDetails?.resumeName || profile?.resumeName || "",
          skills: application.candidateDetails?.skills?.length ? application.candidateDetails.skills : (profile?.skills || []),
          education: application.candidateDetails?.education || profile?.education || "",
        },
      };
    }));
  } catch (error) {
    return res.status(500).json({ error: "Unable to load applicants." });
  }
});

router.patch("/applications/:id/status", requireRecruiter, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: "Invalid application ID." });
  }
  const allowed = ["pending", "under_review", "shortlisted", "assessment", "interview", "selected", "rejected"];
  const status = clean(req.body?.status).toLowerCase();
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: "Choose a valid application stage." });
  }
  try {
    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ error: "Application not found." });

    const ListingModel = application.listingModel === "Job" ? Job : Internship;
    const listing = await ListingModel.findOne({
      _id: application.listingId,
      postedByUid: req.user.uid,
    }).lean();
    if (!listing) return res.status(403).json({ error: "You cannot manage this application." });

    const previousStatus = application.status;
    application.status = status;
    if (req.body?.stageDetails && typeof req.body.stageDetails === "object") {
      application.stageDetails = { ...(application.stageDetails || {}), ...req.body.stageDetails };
    }
    await application.save();

    if (previousStatus !== status) {
      await createUserNotification({
        userId: application.userId || application.user?.uid,
        type: "application_stage_updated",
        title: "Application update",
        message: `Your application for ${listing.title || "the opportunity"} at ${listing.company} moved to "${status.replace("_", " ")}".`,
        applicationId: application._id,
      });
      try {
        const emailResult = await sendApplicationStatusEmail({
          email: application.user?.email,
          applicantName: application.user?.name,
          listingTitle: listing.title,
          company: listing.company,
          status: status.replace("_", " "),
        });
        console.log("Recruiter stage email notification:", emailResult);
      } catch (emailError) {
        console.error("Application stage saved, but email failed:", emailError.response?.data || emailError.message);
      }
    }

    return res.status(200).json({ success: true, application });
  } catch (error) {
    console.error("Unable to update recruiter application:", error);
    return res.status(500).json({ error: "Unable to update application." });
  }
});

router.patch("/applications/:id/interview", requireRecruiter, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ error: "Invalid application ID." });
  const scheduledAt = new Date(req.body?.scheduledAt);
  const mode = clean(req.body?.mode).toLowerCase();
  const meetingLink = clean(req.body?.meetingLink);
  const notes = clean(req.body?.notes);
  if (!req.body?.scheduledAt || Number.isNaN(scheduledAt.getTime())) return res.status(400).json({ error: "Choose a valid interview date and time." });
  if (!["online", "onsite"].includes(mode)) return res.status(400).json({ error: "Interview mode must be online or onsite." });
  if (mode === "online" && meetingLink && !/^https?:\/\//i.test(meetingLink)) return res.status(400).json({ error: "Meeting link must start with http:// or https://." });
  try {
    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ error: "Application not found." });
    const ListingModel = application.listingModel === "Job" ? Job : Internship;
    const listing = await ListingModel.findOne({ _id: application.listingId, postedByUid: req.user.uid }).lean();
    if (!listing) return res.status(403).json({ error: "You cannot manage this application." });
    application.interview = { scheduledAt, mode, meetingLink, notes };
    application.status = "interview";
    await application.save();
    const when = scheduledAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
    await createUserNotification({
      userId: application.userId || application.user?.uid,
      type: "interview_scheduled",
      title: "Interview scheduled",
      message: "Your interview for " + (listing.title || "the opportunity") + " at " + listing.company + " is scheduled for " + when + ".",
      applicationId: application._id,
    });
    try {
      await sendApplicationStatusEmail({
        email: application.user?.email,
        applicantName: application.user?.name,
        listingTitle: listing.title,
        company: listing.company,
        status: "interview scheduled for " + when,
      });
    } catch (emailError) {
      console.error("Interview saved, but email failed:", emailError.response?.data || emailError.message);
    }
    return res.status(200).json({ success: true, application });
  } catch (error) {
    console.error("Unable to schedule interview:", error);
    return res.status(500).json({ error: "Unable to schedule interview." });
  }
});

// Admin-only verification queue.
router.get("/admin/pending", requireAdmin, async (req, res) => {
  try {
    const recruiters = await Recruiter.find({ verificationStatus: "pending" }).sort({ createdAt: 1 }).lean();
    return res.status(200).json(recruiters);
  } catch (error) {
    return res.status(500).json({ error: "Unable to load verification requests." });
  }
});

router.patch("/admin/:id/verification", requireAdmin, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: "Invalid recruiter ID." });
  }
  const status = clean(req.body?.status).toLowerCase();
  if (!["verified", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Verification status must be verified or rejected." });
  }
  try {
    const recruiter = await Recruiter.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          verificationStatus: status,
          verificationNote: clean(req.body?.note),
          verifiedAt: status === "verified" ? new Date() : null,
        },
      },
      { new: true, runValidators: true }
    );
    if (!recruiter) return res.status(404).json({ error: "Recruiter not found." });
    return res.status(200).json({ recruiter });
  } catch (error) {
    return res.status(500).json({ error: "Unable to update recruiter verification." });
  }
});

module.exports = router;
