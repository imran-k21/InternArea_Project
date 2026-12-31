import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api";
import "./recruiter.css";

export default function CompanyProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get(`/api/recruiter/company/${id}`)
      .then((response) => { if (active) setData(response.data); })
      .catch((err) => { if (active) setError(err.response?.data?.error || "Unable to load company profile."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <main className="recruiter-page"><section className="recruiter-card recruiter-narrow">Loading company profile...</section></main>;
  if (error || !data) return <main className="recruiter-page"><section className="recruiter-card recruiter-narrow"><h1>Company unavailable</h1><p>{error || "This company profile could not be found."}</p><Link to="/jobs">Explore jobs</Link></section></main>;

  const company = data.company;
  return (
    <main className="recruiter-page">
      <section className="recruiter-shell">
        <section className="recruiter-card">
          <span className="recruiter-eyebrow">Verified company</span>
          <h1>{company.companyName}</h1>
          <p>{[company.industry, company.location, company.companySize].filter(Boolean).join(" · ")}</p>
          {company.description && <p className="company-description">{company.description}</p>}
          {company.website && <p><a href={company.website} target="_blank" rel="noreferrer">Visit company website ↗</a></p>}
        </section>
        <section className="recruiter-card">
          <h2>Open opportunities ({data.opportunities.length})</h2>
          {data.opportunities.length ? <div className="recruiter-listings">{data.opportunities.map((item) => (
            <article className="recruiter-listing" key={item._id}>
              <div><span className="recruiter-eyebrow">{item.listingType}</span><h3>{item.title}</h3><p>{item.location || "Location not specified"} · {item.category || "General"}</p><p>{item.listingType === "job" ? item.Experience : item.Duration}</p></div>
              <Link className="recruiter-primary-link" to={item.listingType === "job" ? "/job_detail" : "/intern_detail"} state={{ item, id: item._id }}>View opportunity</Link>
            </article>
          ))}</div> : <p>This company has no open opportunities right now.</p>}
        </section>
      </section>
    </main>
  );
}
