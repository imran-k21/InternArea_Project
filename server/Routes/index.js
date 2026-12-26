
const express = require("express");
const router = express.Router();

const ApplicationRoute = require("./ApplicationRoute");
const intern = require("./internshipRoute");
const job = require("./jobRoute");
const admin = require("./admin");
const profile = require("./profileRoute");\nconst notification = require("./notificationRoute");

router.get("/", (req, res) => {
  res.send("this is backend");
});

router.use("/application", ApplicationRoute);
router.use("/internship", intern);
router.use("/job", job);
router.use("/admin", admin);
router.use("/profile", profile);\nrouter.use("/notification", notification);

module.exports = router;
