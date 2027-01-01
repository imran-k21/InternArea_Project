import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { toast } from "react-toastify";
import { auth } from "../firebase/firebase";
import api from "../api";
import "./recruiter.css";

const initialForm = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  companyName: "",
  website: "",
  industry: "",
  companySize: "",
  location: "",
  description: "",
};

export default function RecruiterRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({
    ...initialForm,
    name: auth.currentUser?.displayName || "",
    email: auth.currentUser?.email || "",
  }));
  const [saving, setSaving] = useState(false);
  const currentUser = auth.currentUser;

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();

    if (!form.name.trim() || !form.companyName.trim()) {
      toast.error("Enter your full name and company name.");
      return;
    }
    if (!auth.currentUser && !form.email.trim()) {
      toast.error("Enter your work email address.");
      return;
    }
    if (!auth.currentUser && form.password.length < 6) {
      toast.error("Password must contain at least 6 characters.");
      return;
    }
    if (!auth.currentUser && form.password !== form.confirmPassword) {
      toast.error("The passwords do not match.");
      return;
    }

    try {
      setSaving(true);
      let account = auth.currentUser;

      // Create a Firebase account for new recruiters. Existing signed-in
      // InternArea users can register a company with their current account.
      if (!account) {
        const credential = await createUserWithEmailAndPassword(
          auth,
          form.email.trim(),
          form.password
        );
        account = credential.user;
        await updateProfile(account, { displayName: form.name.trim() });
      } else if (!account.displayName && form.name.trim()) {
        await updateProfile(account, { displayName: form.name.trim() });
      }

      const response = await api.post("/api/recruiter/register", {
        name: form.name.trim(),
        companyName: form.companyName.trim(),
        website: form.website.trim(),
        industry: form.industry.trim(),
        companySize: form.companySize,
        location: form.location.trim(),
        description: form.description.trim(),
      });

      toast.success(response.data?.message || "Company profile submitted for verification.");
      navigate("/recruiter/dashboard");
    } catch (error) {
      console.error("Recruiter registration failed:", error);
      const code = error.code;
      const message =
        error.response?.data?.error ||
        (code === "auth/email-already-in-use"
          ? "An account already exists with this email. Please sign in and register your company."
          : code === "auth/invalid-email"
            ? "Enter a valid email address."
            : error.message) ||
        "Unable to complete recruiter registration.";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="recruiter-page recruiter-register-page">
      <section className="recruiter-register-layout">
        <aside className="recruiter-register-intro">
          <span className="recruiter-register-kicker">INTERNAREA FOR EMPLOYERS</span>
          <div className="recruiter-register-illustration" aria-hidden="true">
            <span className="recruiter-illustration-orbit orbit-one" />
            <span className="recruiter-illustration-orbit orbit-two" />
            <span className="recruiter-illustration-card">
              <span className="illustration-card-mark">IA</span>
              <span className="illustration-card-lines"><i /><i /><i /></span>
              <span className="illustration-card-check">✓</span>
            </span>
          </div>
          <h1>Build your team with the right talent.</h1>
          <p>Create your recruiter account, add your company details and connect with candidates looking for their next opportunity.</p>
          <ul className="recruiter-register-benefits">
            <li><span>✓</span> Publish jobs and internships</li>
            <li><span>✓</span> Review and manage applications</li>
            <li><span>✓</span> Schedule interviews with candidates</li>
          </ul>
          <p className="recruiter-register-note">Company profiles are reviewed before publishing access is enabled.</p>
        </aside>

        <section className="recruiter-register-panel">
          <div className="recruiter-register-panel-heading">
            <span className="recruiter-eyebrow">GET STARTED</span>
            <h2>Register your company</h2>
            <p>Enter your account and company details to request recruiter access.</p>
          </div>

          <form className="recruiter-form recruiter-register-form" onSubmit={submit}>
            <div className="recruiter-register-section-title">
              <span className="recruiter-register-step">01</span>
              <div><strong>Account details</strong><small>Your recruiter sign-in information</small></div>
            </div>

            <label>Full name <span className="recruiter-required">*</span>
              <input name="name" autoComplete="name" value={form.name} onChange={update} placeholder="Your full name" required />
            </label>

            {currentUser ? (
              <label>Email address
                <input value={currentUser.email || ""} readOnly aria-readonly="true" />
                <small className="recruiter-field-hint">Using your currently signed-in InternArea account.</small>
              </label>
            ) : (
              <div className="recruiter-form-grid">
                <label>Work email <span className="recruiter-required">*</span>
                  <input name="email" type="email" autoComplete="email" value={form.email} onChange={update} placeholder="you@company.com" required />
                </label>
                <label>Password <span className="recruiter-required">*</span>
                  <input name="password" type="password" autoComplete="new-password" minLength="6" value={form.password} onChange={update} placeholder="At least 6 characters" required />
                </label>
                <label className="recruiter-register-confirm">Confirm password <span className="recruiter-required">*</span>
                  <input name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={update} placeholder="Re-enter password" required />
                </label>
              </div>
            )}

            <div className="recruiter-register-divider" />
            <div className="recruiter-register-section-title">
              <span className="recruiter-register-step">02</span>
              <div><strong>Company details</strong><small>Tell candidates about your organisation</small></div>
            </div>

            <label>Company name <span className="recruiter-required">*</span>
              <input name="companyName" value={form.companyName} onChange={update} placeholder="Registered or trading company name" required />
            </label>
            <div className="recruiter-form-grid">
              <label>Company website
                <input name="website" type="url" value={form.website} onChange={update} placeholder="https://company.com" />
              </label>
              <label>Industry
                <input name="industry" value={form.industry} onChange={update} placeholder="e.g. IT, Finance, Healthcare" />
              </label>
              <label>Company size
                <select name="companySize" value={form.companySize} onChange={update}>
                  <option value="">Select company size</option>
                  <option>1–10 employees</option>
                  <option>11–50 employees</option>
                  <option>51–200 employees</option>
                  <option>201–500 employees</option>
                  <option>500+ employees</option>
                </select>
              </label>
              <label>Company location
                <input name="location" value={form.location} onChange={update} placeholder="City, State" />
              </label>
            </div>
            <label>About the company
              <textarea name="description" rows="4" value={form.description} onChange={update} placeholder="A short introduction to your company, products or services." />
            </label>

            <div className="recruiter-register-submit-area">
              <p>By continuing, you submit your company profile for admin verification.</p>
              <button className="recruiter-primary recruiter-full-button" type="submit" disabled={saving}>
                {saving ? "Creating recruiter account..." : "Create recruiter account"}
              </button>
              <p className="recruiter-auth-switch">Already have an account? <Link to="/recruiter/login">Sign in</Link></p>
            </div>
          </form>
        </section>
      </section>
    </main>
  );
}
