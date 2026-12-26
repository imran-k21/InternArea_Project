const axios = require("axios");

const MSG91_FLOW_URL = "https://control.msg91.com/api/v5/flow";

function normalizeIndianMobile(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return "";
}

async function sendTemplateSms({ templateId, phoneNumber, variables }) {
  const authKey = process.env.MSG91_AUTH_KEY;
  const mobile = normalizeIndianMobile(phoneNumber);

  if (!authKey || !templateId) {
    console.warn("MSG91 SMS skipped: MSG91_AUTH_KEY or template ID is not configured.");
    return { sent: false, reason: "not_configured" };
  }

  if (!mobile) {
    console.warn("MSG91 SMS skipped: applicant has no valid Indian mobile number.");
    return { sent: false, reason: "invalid_or_missing_mobile" };
  }

  const recipients = {
    mobiles: mobile,
    ...variables,
  };

  const response = await axios.post(
    MSG91_FLOW_URL,
    {
      template_id: templateId,
      realTimeResponse: "1",
      recipients: [recipients],
    },
    {
      headers: {
        accept: "application/json",
        authkey: authKey,
        "content-type": "application/json",
      },
      timeout: 10000,
    }
  );

  if (String(response.data?.type || "").toLowerCase() !== "success") {
    throw new Error(response.data?.message || "MSG91 did not accept the SMS request");
  }

  return { sent: true, requestId: response.data?.message || null };
}

async function sendApplicationSubmittedSms({
  phoneNumber,
  applicantName,
  listingTitle,
  company,
}) {
  return sendTemplateSms({
    templateId: process.env.MSG91_APPLICATION_TEMPLATE_ID,
    phoneNumber,
    variables: {
      VAR1: applicantName || "Applicant",
      VAR2: listingTitle || "the opportunity",
      VAR3: company || "the company",
    },
  });
}

async function sendApplicationStatusSms({
  phoneNumber,
  applicantName,
  listingTitle,
  company,
  status,
}) {
  return sendTemplateSms({
    templateId: process.env.MSG91_STATUS_TEMPLATE_ID,
    phoneNumber,
    variables: {
      VAR1: applicantName || "Applicant",
      VAR2: listingTitle || "the opportunity",
      VAR3: company || "the company",
      VAR4: status,
    },
  });
}

module.exports = {
  sendApplicationSubmittedSms,
  sendApplicationStatusSms,
};
