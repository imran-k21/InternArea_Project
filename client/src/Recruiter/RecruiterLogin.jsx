import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signInWithRedirect } from "firebase/auth";
import { toast } from "react-toastify";
import { auth, provider } from "../firebase/firebase";
import "./recruiter.css";

export default function RecruiterLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const finishLogin = () => {
    toast.success("Recruiter sign-in successful");
    navigate("/recruiter/dashboard");
  };

  const loginWithEmail = async (event) => {
    event.preventDefault();
    if (!email.trim() || !password) return toast.error("Enter your email and password.");
    try {
      setBusy(true);
      await signInWithEmailAndPassword(auth, email.trim(), password);
      finishLogin();
    } catch (error) {
      toast.error(error.message || "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  };

  const loginWithGoogle = async () => {
    try {
      setBusy(true);
      await signInWithPopup(auth, provider);
      finishLogin();
    } catch (error) {
      if (error.code === "auth/popup-blocked" || error.code === "auth/operation-not-supported-in-this-environment") {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectError) {
          toast.error(redirectError.message || "Google sign-in failed.");
        }
      } else {
        toast.error(error.message || "Google sign-in failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    if (!email.trim()) return toast.info("Enter your email address first.");
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast.success("Password reset email sent.");
    } catch (error) {
      toast.error(error.message || "Unable to send reset email.");
    }
  };

  return (
    <main className="recruiter-page recruiter-auth-page">
      <section className="recruiter-card recruiter-auth-card">
        <span className="recruiter-eyebrow">InternArea for employers</span>
        <h1>Recruiter sign in</h1>
        <p>Sign in to manage your company, publish opportunities and review applicants.</p>
        <button type="button" className="recruiter-google-button" onClick={loginWithGoogle} disabled={busy}>
          <span aria-hidden="true">G</span> Continue with Google
        </button>
        <div className="recruiter-auth-divider"><span>or continue with email</span></div>
        <form className="recruiter-form" onSubmit={loginWithEmail}>
          <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" required /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required /></label>
          <button type="button" className="recruiter-forgot" onClick={resetPassword}>Forgot password?</button>
          <button className="recruiter-primary recruiter-full-button" type="submit" disabled={busy}>{busy ? "Signing in..." : "Sign in to recruiter portal"}</button>
        </form>
        <p className="recruiter-auth-switch">New to InternArea? <Link to="/recruiter/register">Register your company</Link></p>
        <p className="recruiter-auth-switch recruiter-candidate-switch">Looking for a job? <Link to="/login">Candidate login</Link></p>
      </section>
    </main>
  );
}
