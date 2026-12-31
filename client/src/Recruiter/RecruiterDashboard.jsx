import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../api";
import "./recruiter.css";

const initialListing = {
  listingType: "job", title: "", category: "", location: "", description: "",
  experience: "", duration: "", compensation: "", openings: "1",
  whoCanApply: "", perks: "", startDate: "", additionalInfo: "",
};

const stages = ["under_review", "shortlisted", "assessment", "interview", "selected", "rejected"];

export default function RecruiterDashboard() {
  const [profile, setProfile] = useState(null);
  const [dashboard, setDashboard] = useState({ listings: [], applicationCount: 0, pendingCount: 0 });
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingListingId, setEditingListingId] = useState(null);
  const [listing, setListing] = useState(initialListing);
  const [selectedListing, setSelectedListing] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [applicantsLoading, setApplicantsLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const me = await api.get("/api/recruiter/me");
      setProfile(me.data);
      if (me.data?.verificationStatus === "verified") {
        const result = await api.get("/api/recruiter/dashboard");
        setDashboard(result.data);
      }
    } catch (error) {
      if (error.response?.status === 401) toast.error("Please sign in again.");
      else toast.error(error.response?.data?.error || "Unable to load recruiter workspace.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const updateListing = (event) => setListing((current) => ({ ...current, [event.target.name]: event.target.value }));

  const publishListing = async (event) => {
    event.preventDefault();
    if (!listing.title.trim()) return toast.error("Enter an opportunity title.");
    try {
      setPublishing(true);
      if (editingListingId) {
        await api.patch("/api/recruiter/listings/" + editingListingId, listing);
        toast.success("Opportunity updated.");
      } else {
        await api.post("/api/recruiter/listings", listing);
        toast.success("Opportunity published.");
      }
      setEditingListingId(null);
      setListing(initialListing);
      setShowForm(false);
      await loadDashboard();
    } catch (error) {
      toast.error(error.response?.data?.error || "Unable to publish opportunity.");
    } finally {
      setPublishing(false);
    }
  };

  const startEditListing = (item) => {
    setEditingListingId(item._id);
    setListing({ listingType: item.listingType, title: item.title || "", category: item.category || "", location: item.location || "", description: item.listingType === "job" ? item.aboutJob || "" : item.aboutInternship || "", experience: item.Experience || "", duration: item.Duration || "", compensation: item.listingType === "job" ? item.CTC || "" : item.stipend || "", openings: item.numberOfopning || "", whoCanApply: item.Whocanapply || "", perks: Array.isArray(item.perks) ? item.perks.join(", ") : "", startDate: item.StartDate || "", additionalInfo: item.AdditionalInfo || "" });
    setShowForm(true);
    setSelectedListing(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleListing = async (item) => {
    const nextStatus = item.listingStatus === "closed" ? "active" : "closed";
    try {
      await api.patch(`/api/recruiter/listings/${item._id}/status`, { status: nextStatus });
      toast.success(nextStatus === "active" ? "Opportunity reopened." : "Opportunity closed.");
      await loadDashboard();
    } catch (error) {
      toast.error(error.response?.data?.error || "Unable to update opportunity.");
    }
  };

  const viewApplicants = async (item) => {
    setSelectedListing(item);
    setApplicants([]);
    setApplicantsLoading(true);
    try {
      const response = await api.get(`/api/recruiter/listings/${item._id}/applications`);
      setApplicants(response.data);
    } catch (error) {
      toast.error(error.response?.data?.error || "Unable to load applicants.");
    } finally {
      setApplicantsLoading(false);
    }
  };

  const scheduleInterview = async (event, applicationId) => {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = { scheduledAt: form.scheduledAt.value, mode: form.mode.value, meetingLink: form.meetingLink.value, notes: form.notes.value };
    try {
      const response = await api.patch("/api/recruiter/applications/" + applicationId + "/interview", payload);
      setApplicants((current) => current.map((item) => item._id === applicationId ? response.data.application : item));
      toast.success("Interview scheduled and candidate notified.");
      await loadDashboard();
    } catch (error) {
      toast.error(error.response?.data?.error || "Unable to schedule interview.");
    }
  };

  const updateApplicationStage = async (applicationId, status) => {
    try {
      const response = await api.patch(`/api/recruiter/applications/${applicationId}/status`, { status });
      setApplicants((current) => current.map((item) => item._id === applicationId ? { ...item, status, stageDetails: response.data.application?.stageDetails || item.stageDetails } : item));
      toast.success("Application stage updated.");
      await loadDashboard();
    } catch (error) {
      toast.error(error.response?.data?.error || "Unable to update application.");
    }
  };

  if (loading) return <main className="recruiter-page"><section className="recruiter-card">Loading recruiter workspace...</section></main>;

  if (!profile) {
    return <main className="recruiter-page"><section className="recruiter-card recruiter-narrow"><h1>No company profile yet</h1><p>Register your company to request recruiter access.</p><Link className="recruiter-primary-link" to="/recruiter/register">Create company profile</Link></section></main>;
  }

  if (profile.verificationStatus !== "verified") {
    return (
      <main className="recruiter-page">
        <section className="recruiter-card recruiter-narrow">
          <span className="recruiter-eyebrow">Company verification</span>
          <h1>{profile.companyName}</h1>
          <span className={`recruiter-status status-${profile.verificationStatus}`}>{profile.verificationStatus}</span>
          <p>{profile.verificationStatus === "pending" ? "Your company profile has been submitted. Our admin team will review it before enabling job and internship publishing." : "Your company profile needs attention. Please contact InternArea support for the next steps."}</p>
          {profile.website && <p>Website: <a href={profile.website} target="_blank" rel="noreferrer">{profile.website}</a></p>}
        </section>
      </main>
    );
  }

  return (
    <main className="recruiter-page">
      <section className="recruiter-shell">
        <header className="recruiter-heading">
          <div><span className="recruiter-eyebrow">Recruiter workspace</span><h1>Welcome, {profile.companyName}</h1><p>Publish opportunities and manage your candidate pipeline.</p></div>
          <div className="recruiter-actions"><Link className="recruiter-secondary" to={"/companies/" + profile._id}>View public company page</Link><button className="recruiter-primary" onClick={() => { setEditingListingId(null); setListing(initialListing); setShowForm((value) => !value); }}>{showForm ? "Close form" : "＋ Post an opportunity"}</button></div>
        </header>

        <div className="recruiter-stats">
          <article><span>Published opportunities</span><strong>{dashboard.listings.length}</strong></article>
          <article><span>Total applications</span><strong>{dashboard.applicationCount}</strong></article>
          <article><span>Awaiting review</span><strong>{dashboard.pendingCount}</strong></article>
          <article><span>Shortlisted</span><strong>{dashboard.shortlistedCount || 0}</strong></article>
          <article><span>Interviews</span><strong>{dashboard.interviewCount || 0}</strong></article>
          <article><span>Selected</span><strong>{dashboard.selectedCount || 0}</strong></article>
        </div>

        {showForm && <form className="recruiter-card recruiter-form" onSubmit={publishListing}>
          <h2>{editingListingId ? "Edit opportunity" : "Post a new opportunity"}</h2>
          <div className="recruiter-form-grid">
            <label>Opportunity type<select name="listingType" value={listing.listingType} onChange={updateListing}><option value="job">Full-time / Part-time job</option><option value="internship">Internship</option></select></label>
            <label>Title *<input name="title" value={listing.title} onChange={updateListing} required placeholder="e.g. React Developer Intern" /></label>
            <label>Category<input name="category" value={listing.category} onChange={updateListing} placeholder="Engineering" /></label>
            <label>Location<input name="location" value={listing.location} onChange={updateListing} placeholder="Remote / Bengaluru" /></label>
            {listing.listingType === "job" ? <label>Experience<input name="experience" value={listing.experience} onChange={updateListing} placeholder="0–2 years" /></label> : <label>Duration<input name="duration" value={listing.duration} onChange={updateListing} placeholder="3 months" /></label>}
            <label>{listing.listingType === "job" ? "Salary / CTC" : "Stipend"}<input name="compensation" value={listing.compensation} onChange={updateListing} placeholder="₹20,000 per month" /></label>
            <label>Number of openings<input name="openings" value={listing.openings} onChange={updateListing} /></label>
            <label>Start date<input name="startDate" value={listing.startDate} onChange={updateListing} placeholder="Immediately" /></label>
          </div>
          <label>Opportunity description<textarea name="description" rows="4" value={listing.description} onChange={updateListing} /></label>
          <label>Who can apply<textarea name="whoCanApply" rows="2" value={listing.whoCanApply} onChange={updateListing} /></label>
          <label>Perks (comma separated)<input name="perks" value={listing.perks} onChange={updateListing} placeholder="Certificate, Flexible hours" /></label>
          <label>Additional information<textarea name="additionalInfo" rows="2" value={listing.additionalInfo} onChange={updateListing} /></label>
          <button className="recruiter-primary" disabled={publishing}>{publishing ? "Saving..." : editingListingId ? "Save changes" : "Publish opportunity"}</button>
        </form>}

        <section className="recruiter-card">
          <h2>Your opportunities</h2>
          {dashboard.listings.length === 0 ? <p>You haven't posted any opportunities yet.</p> : <div className="recruiter-listings">
            {dashboard.listings.map((item) => <article className="recruiter-listing" key={item._id}>
              <div><span className="recruiter-eyebrow">{item.listingType}</span><h3>{item.title}</h3><p>{item.location || "Location not specified"} · {item.category || "General"}</p><span className={`recruiter-status status-${item.listingStatus || "active"}`}>{item.listingStatus || "active"}</span></div>
              <div className="recruiter-actions"><button onClick={() => viewApplicants(item)}>View applicants</button><button className="recruiter-secondary" onClick={() => startEditListing(item)}>Edit</button><button className="recruiter-secondary" onClick={() => toggleListing(item)}>{item.listingStatus === "closed" ? "Reopen" : "Close listing"}</button></div>
            </article>)}
          </div>}
        </section>

        {selectedListing && <section className="recruiter-card">
          <div className="recruiter-section-heading"><div><span className="recruiter-eyebrow">Candidate pipeline</span><h2>Applicants for {selectedListing.title}</h2></div><button className="recruiter-secondary" onClick={() => setSelectedListing(null)}>Close</button></div>
          {applicantsLoading ? <p>Loading applicants...</p> : applicants.length === 0 ? <p>No applications received for this opportunity yet.</p> : <div className="recruiter-applicants">
            {applicants.map((applicant) => <article key={applicant._id}>
              <div className="candidate-summary">
                <strong>{applicant.user?.name || "Applicant"}</strong>
                <p>{applicant.user?.email || "No email"} · {applicant.user?.phoneNumber || "No phone"}</p>
                <small>Applied {new Date(applicant.createAt).toLocaleDateString()}</small>
                <p><b>Availability:</b> {applicant.candidateDetails?.availability?.replaceAll("_", " ") || "Not provided"} {applicant.candidateDetails?.noticePeriod ? `· ${applicant.candidateDetails.noticePeriod}` : ""}</p>
                <p><b>Education:</b> {applicant.candidateDetails?.education || "Not provided"}</p>
                <p><b>Skills:</b> {applicant.candidateDetails?.skills?.length ? applicant.candidateDetails.skills.join(", ") : "Not provided"}</p>
                {applicant.candidateDetails?.resumeUrl ? <a className="candidate-resume-link" href={applicant.candidateDetails.resumeUrl} target="_blank" rel="noreferrer">View / download {applicant.candidateDetails.resumeName || "candidate resume"} ↗</a> : <p className="text-amber-700">No resume link provided</p>}
              </div>
              <label>Stage<select value={applicant.status} onChange={(event) => updateApplicationStage(applicant._id, event.target.value)}><option value="pending">Pending</option>{stages.map((stage) => <option key={stage} value={stage}>{stage.replace("_", " ")}</option>)}</select></label>
              {applicant.status === "interview" && <details open><summary>Interview details & scheduling</summary><form className="recruiter-form interview-form" onSubmit={(event) => scheduleInterview(event, applicant._id)}><label>Date and time<input name="scheduledAt" type="datetime-local" defaultValue={applicant.interview?.scheduledAt ? new Date(applicant.interview.scheduledAt).toISOString().slice(0, 16) : ""} required /></label><label>Interview mode<select name="mode" defaultValue={applicant.interview?.mode || "online"}><option value="online">Online</option><option value="onsite">On-site</option></select></label><label>Meeting link / venue<input name="meetingLink" type="text" defaultValue={applicant.interview?.meetingLink || ""} placeholder="Meeting URL or office address" /></label><label>Candidate instructions<textarea name="notes" rows="2" defaultValue={applicant.interview?.notes || ""} /></label><button className="recruiter-primary" type="submit">Save / update interview</button></form></details>}
              {applicant.status === "assessment" && <details open><summary>Assessment details</summary><form className="recruiter-form interview-form" onSubmit={async (event) => { event.preventDefault(); const form = event.currentTarget; try { const response = await api.patch(`/api/recruiter/applications/${applicant._id}/status`, { status: "assessment", stageDetails: { assessmentTitle: form.assessmentTitle.value, assessmentLink: form.assessmentLink.value, assessmentDeadline: form.assessmentDeadline.value, assessmentInstructions: form.assessmentInstructions.value } }); setApplicants((items) => items.map((item) => item._id === applicant._id ? response.data.application : item)); toast.success("Assessment details saved."); } catch (error) { toast.error(error.response?.data?.error || "Unable to save assessment details."); } }}><label>Assessment title<input name="assessmentTitle" defaultValue={applicant.stageDetails?.assessmentTitle || ""} placeholder="Technical assessment" /></label><label>Assessment link<input name="assessmentLink" type="url" defaultValue={applicant.stageDetails?.assessmentLink || ""} placeholder="https://..." /></label><label>Submission deadline<input name="assessmentDeadline" type="datetime-local" defaultValue={applicant.stageDetails?.assessmentDeadline || ""} /></label><label>Instructions<textarea name="assessmentInstructions" defaultValue={applicant.stageDetails?.assessmentInstructions || ""} rows="2" /></label><button className="recruiter-primary" type="submit">Save assessment details</button></form></details>}
              {applicant.status === "shortlisted" && <details><summary>Shortlist / next-step notes</summary><form className="recruiter-form interview-form" onSubmit={async (event) => { event.preventDefault(); try { const response = await api.patch(`/api/recruiter/applications/${applicant._id}/status`, { status: "shortlisted", stageDetails: { recruiterNotes: event.currentTarget.recruiterNotes.value } }); setApplicants((items) => items.map((item) => item._id === applicant._id ? response.data.application : item)); toast.success("Shortlist notes saved."); } catch (error) { toast.error(error.response?.data?.error || "Unable to save notes."); } }}><label>Recruiter notes<textarea name="recruiterNotes" rows="3" defaultValue={applicant.stageDetails?.recruiterNotes || ""} placeholder="Internal next steps / candidate feedback" /></label><button className="recruiter-primary" type="submit">Save notes</button></form></details>}
              {(applicant.status === "selected" || applicant.status === "rejected") && <details open><summary>{applicant.status === "selected" ? "Selection / offer notes" : "Rejection feedback"}</summary><form className="recruiter-form interview-form" onSubmit={async (event) => { event.preventDefault(); try { const response = await api.patch(`/api/recruiter/applications/${applicant._id}/status`, { status: applicant.status, stageDetails: { decisionNotes: event.currentTarget.decisionNotes.value } }); setApplicants((items) => items.map((item) => item._id === applicant._id ? response.data.application : item)); toast.success("Decision notes saved."); } catch (error) { toast.error(error.response?.data?.error || "Unable to save decision notes."); } }}><label>{applicant.status === "selected" ? "Offer / joining instructions" : "Feedback / reason"}<textarea name="decisionNotes" rows="3" defaultValue={applicant.stageDetails?.decisionNotes || ""} placeholder="Add next steps or feedback for the candidate" /></label><button className="recruiter-primary" type="submit">Save details</button></form></details>}
              {applicant.interview?.scheduledAt && <p className="interview-summary">Interview: {new Date(applicant.interview.scheduledAt).toLocaleString()} · {applicant.interview.mode}</p>}
              <details><summary>Cover letter</summary><p>{applicant.coverLetter}</p></details>
            </article>)}
          </div>}
        </section>}
      </section>
    </main>
  );
}
