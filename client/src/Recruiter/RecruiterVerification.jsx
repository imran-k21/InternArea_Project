import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import api from "../api";
import "./recruiter.css";

export default function RecruiterVerification() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  const load = async () => {
    try {
      const response = await api.get("/api/recruiter/admin/pending");
      setRequests(response.data);
    } catch (error) {
      toast.error(error.response?.data?.error || "Unable to load recruiter requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const review = async (item, status) => {
    try {
      setBusyId(item._id);
      await api.patch(`/api/recruiter/admin/${item._id}/verification`, { status });
      toast.success(status === "verified" ? "Company verified." : "Company rejected.");
      setRequests((current) => current.filter((request) => request._id !== item._id));
    } catch (error) {
      toast.error(error.response?.data?.error || "Unable to update verification.");
    } finally {
      setBusyId("");
    }
  };

  return <main className="recruiter-page"><section className="recruiter-shell"><header className="recruiter-heading"><div><span className="recruiter-eyebrow">Admin</span><h1>Recruiter verification</h1><p>Review company profiles before allowing them to publish opportunities.</p></div></header>
    <section className="recruiter-card">{loading ? <p>Loading requests...</p> : requests.length === 0 ? <p>No pending company verification requests.</p> : <div className="recruiter-listings">
      {requests.map((item) => <article className="recruiter-listing" key={item._id}><div><h3>{item.companyName}</h3><p>{item.name} · {item.email}</p><p>{item.industry || "Industry not provided"} · {item.location || "Location not provided"}</p>{item.website && <a href={item.website} target="_blank" rel="noreferrer">{item.website}</a>}<p>{item.description}</p></div><div className="recruiter-actions"><button disabled={busyId === item._id} onClick={() => review(item, "verified")}>Verify</button><button className="recruiter-danger" disabled={busyId === item._id} onClick={() => review(item, "rejected")}>Reject</button></div></article>)}
    </div>}</section></section></main>;
}
