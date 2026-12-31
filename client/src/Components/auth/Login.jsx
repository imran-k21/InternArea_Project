import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signInWithRedirect } from "firebase/auth";
import { toast } from "react-toastify";
import { auth, provider } from "../../firebase/firebase";
import "./register.css";

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleEmailLogin = async (event) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Enter your email and password.");
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      toast.success("Login successful");
      navigate("/");
    } catch (error) {
      toast.error(error.message || "Unable to log in");
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, provider);
      toast.success("Login successful");
      navigate("/");
    } catch (error) {
      if (error.code === "auth/popup-blocked") {
        try {
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectError) {
          toast.error(redirectError.message || "Google sign-in failed");
          return;
        }
      }
      toast.error(error.message || "Google sign-in failed");
    }
  };

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      toast.error("Enter your email address first.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast.success("Password reset email sent.");
    } catch (error) {
      toast.error(error.message || "Unable to send password reset email");
    }
  };

  return (
    <div className="form-page">
      <div className="form">
        <h1>Welcome Back</h1>
        <p className="para3">Login to continue to InternArea</p>
        <div className="regi">
          <div className="py-6">
            <div className="flex bg-white rounded-lg justify-center shadow-lg overflow-hidden mx-auto max-w-sm lg:max-w-4xl">
              <div className="w-full p-8">
                <button type="button" onClick={handleGoogleLogin} className="flex items-center justify-center mt-4 text-gray-600 bg-slate-100 rounded-lg hover:bg-gray-200 w-full h-11 font-semibold">
                  <span className="mr-3 text-xl font-bold text-blue-600">G</span>
                  Continue with Google
                </button>
                <div className="mt-5 flex items-center justify-between">
                  <span className="border-b w-1/5"></span>
                  <span className="text-xs text-gray-500 uppercase">or login with email</span>
                  <span className="border-b w-1/5"></span>
                </div>
                <form onSubmit={handleEmailLogin}>
                  <div className="mt-5">
                    <label htmlFor="login-email" className="block text-gray-700 text-sm font-bold mb-2">Email</label>
                    <input id="login-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="john@example.com" className="text-gray-700 border border-gray-300 rounded py-2 px-4 block w-full" />
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between items-center">
                      <label htmlFor="login-password" className="block text-gray-700 text-sm font-bold mb-2">Password</label>
                      <button type="button" onClick={handlePasswordReset} className="text-xs text-blue-500">Forgot password?</button>
                    </div>
                    <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" className="text-gray-700 border border-gray-300 rounded py-2 px-4 block w-full" />
                  </div>
                  <button type="submit" className="bg-blue-500 h-10 text-white font-bold mt-7 px-4 w-full rounded hover:bg-blue-600">Login</button>
                </form>
                <p className="mt-5 text-sm text-center">Don't have an account? <Link to="/register" className="text-blue-500 font-semibold">Register</Link></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
