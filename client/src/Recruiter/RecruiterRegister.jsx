import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { selectUser } from "../Feature/Userslice";
import api from "../api";
import "./recruiter.css";

export default function RecruiterRegister() {
  const user = useSelector(selectUser);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: user?.name || "",
    companyName: "",
    website: "",
    industry: "",
    companySize: "",
    location: "",
    description: "",
  });
  const [saving, setSaving] = useState(false);

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!user?.uid) {
      toast.info("Please log in with your student account first.");
      navigate("/recruiter/login");
      return;
    }
    if (!form.name.trim() || !form.companyName.trim()) {
      toast.error("Your name and company name are required.");
      return;
    }
    try {
      setSaving(true);
      const response = await api.post("/api/recruiter/register", form);
      toast.success(response.data.message || "Company profile submitted.");
      navigate("/recruiter/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.error || "Unable to submit company profile.");
    } finally {
      setSaving(false);
    }
  };

  if (!user?.uid) {
    return (
      <main className="recruiter-page">
        <section className="recruiter-card recruiter-narrow">
          <span className="recruiter-eyebrow">Recruiter workspace</span>
          <h1>Sign in to register your company</h1>
          <p>Use your InternArea account first. You can then submit your company details for verification.</p>
          <Link className="recruiter-primary-link" to="/recruiter/login">Recruiter sign in</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="recruiter-page">
      <section className="recruiter-card recruiter-narrow">
        <span className="recruiter-eyebrow">For employers</span>
        <h1>Create your company profile</h1>
        <p>Submit your details for review. Verified recruiters can publish jobs and internships and manage applicants.</p>
        <form className="recruiter-form" onSubmit={submit}>
          <label>Your name<input name="name" value={form.name} onChange={update} required /></label>
          <label>Company name *<input name="companyName" value={form.companyName} onChange={update} required /></label>
          <label>Company website<input name="website" type="url" placeholder="https://example.com" value={form.website} onChange={update} /></label>
          <div className="recruiter-form-grid">
            <label>Industry<input name="industry" placeholder="Software, Finance..." value={form.industry} onChange={update} /></label>
            <label>Company size<select name="companySize" value={form.companySize} onChange={update}><option value="">Select size</option><option>1–10 employees</option><option>11–50 employees</option><option>51–200 employees</option><option>201–500 employees</option><option>500+ employees</option></select></label>
          </div>
          <label>Company location<input name="location" value={form.location} onChange={update} placeholder="City, State" /></label>
          <label>About the company<textarea name="description" rows="4" value={form.description} onChange={update} placeholder="Briefly describe your company and what it does." /></label>
          <button className="recruiter-primary" disabled={saving}>{saving ? "Submitting..." : "Submit for verification"}</button>
        <p className="recruiter-auth-switch">Already registered? <Link to="/recruiter/login">Sign in to your recruiter account</Link></p>
        </form>
      </section>
    </main>
  );
}
