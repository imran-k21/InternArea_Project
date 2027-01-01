import React from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { useSelector } from "react-redux";
import { selectUser } from "../Feature/Userslice";
import { auth } from "../firebase/firebase";
import "./recruiter.css";

export default function RecruiterLayout() {
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const logout = async () => {
    try {
      await signOut(auth);
      navigate("/recruiter/login");
    } catch (error) {
      console.error("Recruiter logout failed:", error);
    }
  };

  return (
    <div className="recruiter-portal">
      <header className="recruiter-topbar">
        <Link to="/recruiter" className="recruiter-brand"><span className="recruiter-brand-mark">IA</span><span>InternArea <small>RECRUITER</small></span></Link>
        <nav className="recruiter-top-links" aria-label="Recruiter navigation">
          <NavLink to="/recruiter/dashboard">Dashboard</NavLink>
          <NavLink to="/recruiter/register">Company registration</NavLink>
        </nav>
        {user ? <button type="button" className="recruiter-top-login" onClick={logout}>Sign out</button> : <Link className="recruiter-top-login" to="/login">Candidate login</Link>}
      </header>
      <main className="recruiter-portal-content"><Outlet /></main>
      <footer className="recruiter-portal-footer"><span>InternArea Recruiter Portal</span><Link to="/">Back to candidate portal</Link></footer>
    </div>
  );
}
