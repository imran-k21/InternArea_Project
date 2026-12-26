const axios = require("axios");

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

async function sendEmail({ to, toName, subject, htmlContent, textContent }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "InternArea";

  if (!apiKey || !senderEmail) {
    console.warn("Brevo email skipped: API key or sender email is missing.");
    return { sent: false, reason: "not_configured" };
  }

  if (!to || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(to)) {
    console.warn("Brevo email skipped: recipient email is missing or invalid.");
    return { sent: false, reason: "invalid_recipient" };
  }

  const response = await axios.post(
    BREVO_API_URL,
    {
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to, name: toName || "InternArea User" }],
      subject,
      htmlContent,
      textContent,
    },
    {
      headers: {
        "api-key": apiKey,
        accept: "application/json",
        "content-type": "application/json",
      },
      timeout: 15000,
    }
  );

  return {
    sent: true,
    messageId: response.data?.messageId || null,
  };
}

async function sendApplicationSubmittedEmail({ email, applicantName, listingTitle, company }) {
  const name = escapeHtml(applicantName || "Applicant");
  const title = escapeHtml(listingTitle || "the opportunity");
  const organization = escapeHtml(company || "the company");

  return sendEmail({
    to: email,
    toName: applicantName,
    subject: "Your InternArea application has been submitted",
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#333"><h2>Application submitted successfully!</h2><p>Hi ${name},</p><p>Your application has been submitted successfully.</p><p><strong>Opportunity:</strong> ${title}</p><p><strong>Company:</strong> ${organization}</p><p>You can log in to InternArea to track your application status.</p><p>Best regards,<br>InternArea Team</p></div>`,
    textContent: `Hi ${applicantName || "Applicant"}, your application for ${listingTitle || "the opportunity"} at ${company || "the company"} has been submitted successfully on InternArea.`,
  });
}

async function sendApplicationStatusEmail({ email, applicantName, listingTitle, company, status }) {
  const name = escapeHtml(applicantName || "Applicant");
  const title = escapeHtml(listingTitle || "the opportunity");
  const organization = escapeHtml(company || "the company");
  const safeStatus = escapeHtml(status);

  return sendEmail({
    to: email,
    toName: applicantName,
    subject: `Your InternArea application was ${status}`,
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#333"><h2>Application status updated</h2><p>Hi ${name},</p><p>Your application status has been updated to <strong>${safeStatus.toUpperCase()}</strong>.</p><p><strong>Opportunity:</strong> ${title}</p><p><strong>Company:</strong> ${organization}</p><p>Log in to InternArea for further details.</p><p>Best regards,<br>InternArea Team</p></div>`,
    textContent: `Hi ${applicantName || "Applicant"}, your application for ${listingTitle || "the opportunity"} at ${company || "the company"} has been updated to ${status}.`,
  });
}

module.exports = { sendApplicationSubmittedEmail, sendApplicationStatusEmail };
