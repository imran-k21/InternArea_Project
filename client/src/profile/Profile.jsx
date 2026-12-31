
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectUser, login } from "../Feature/Userslice";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../api";

function Profile() {
  const user = useSelector(selectUser);
  const dispatch = useDispatch();

  const [imageError, setImageError] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeName, setResumeName] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [skills, setSkills] = useState("");
  const [education, setEducation] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    let active = true;

    const fetchProfile = async () => {
      try {
        const response = await api.get("/api/profile/me");

        if (active) {
          const savedPhone = response.data.phoneNumber || "";
          setPhoneNumber(savedPhone.startsWith("+91") ? savedPhone.slice(3) : savedPhone);
          setResumeUrl(response.data.resumeUrl || "");
          setResumeName(response.data.resumeName || "");
          setSkills(Array.isArray(response.data.skills) ? response.data.skills.join(", ") : "");
          setEducation(response.data.education || "");
        }
      } catch (error) {
        if (active) {
          toast.error(
            error.response?.data?.error || "Unable to load your profile"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProfile();

    return () => {
      active = false;
    };
  }, [user?.uid]);

  const handlePhoneUpdate = async () => {
    const cleanPhone = phoneNumber.trim();
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast.error("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    try {
      setSaving(true);
      const response = await api.put("/api/profile/me", { phoneNumber: cleanPhone });
      const savedPhone = response.data.profile.phoneNumber || "";
      setPhoneNumber(savedPhone.startsWith("+91") ? savedPhone.slice(3) : savedPhone);
      dispatch(login({ ...user, phoneNumber: savedPhone }));
      toast.success("Mobile number updated successfully!");
    } catch (error) {
      toast.error(error.response?.data?.error || "Unable to update mobile number");
    } finally {
      setSaving(false);
    }
  };

  const handleCareerProfileSave = async () => {
    try {
      setProfileSaving(true);
      const cleanResumeUrl = resumeUrl.trim();
      if (cleanResumeUrl && !(cleanResumeUrl.startsWith("https://") || cleanResumeUrl.startsWith("http://"))) {
        toast.error("Enter a valid Google Drive sharing URL.");
        return;
      }
      const response = await api.put("/api/profile/me", {
        resumeUrl: cleanResumeUrl,
        resumeName: cleanResumeUrl ? (resumeName.trim() || "Google Drive resume") : "",
        skills: skills.split(",").map((skill) => skill.trim()).filter(Boolean),
        education: education.trim(),
      });
      setResumeUrl(response.data.profile.resumeUrl || "");
      setResumeName(response.data.profile.resumeName || "");
      toast.success("Career profile and resume saved successfully!");
    } catch (error) {
      toast.error(error.message || error.response?.data?.error || "Unable to save your resume.");
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div className="profile-wrap">
      <div className="profile-card-main">
        <div className="profile-photo-wrap">
          {user?.photo && !imageError ? (
            <img
              src={user.photo}
              alt={user?.name || "User"}
              className="profile-photo-main"
              onError={() => setImageError(true)}
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="profile-photo-main profile-photo-fallback">
              {(user?.name || "U").charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className="profile-main-content">
          <h2>{user?.name || "InternArea User"}</h2>
          <p className="profile-email">
            {user?.email || "No email available"}
          </p>

          <div className="profile-meta-grid">
            <div>
              <span>UID</span>
              <strong>{user?.uid || "-"}</strong>
            </div>

            <div>
              <span>Phone</span>
              <strong>
                {loading
                  ? "Loading..."
                  : phoneNumber
                    ? `+91 ${phoneNumber}`
                    : "Not provided"}
              </strong>
            </div>
          </div>

          <div className="mt-5">
            <label
              htmlFor="profilePhone"
              className="block text-gray-700 text-sm font-bold mb-2"
            >
              Update Mobile Number
            </label>

            <div className="flex items-center">
              <span className="border border-gray-300 rounded-l py-2 px-3 bg-gray-100">
                +91
              </span>

              <input
                id="profilePhone"
                type="tel"
                maxLength="10"
                placeholder="Enter 10-digit mobile number"
                value={phoneNumber}
                disabled={loading || saving}
                onChange={(e) =>
                  setPhoneNumber(
                    e.target.value.replace(/\D/g, "").slice(0, 10)
                  )
                }
                className="text-gray-700 border border-gray-300 rounded-r py-2 px-4 block w-full"
              />
            </div>

            <button
              type="button"
              onClick={handlePhoneUpdate}
              disabled={loading || saving}
              className="bg-blue-500 text-white font-bold py-2 px-5 mt-3 rounded hover:bg-blue-600 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Mobile Number"}
            </button>
          </div>

          <section className="mt-6 border-t pt-5">
            <h3 className="text-lg font-bold text-gray-800">Career profile & resume</h3>
            <p className="text-sm text-gray-500 mb-3">Paste a Google Drive sharing link to your PDF resume. Set access to "Anyone with the link – Viewer".</p>
            {resumeUrl && <p className="text-sm text-green-700 mb-2">Saved resume: <a href={resumeUrl} target="_blank" rel="noreferrer" className="underline">{resumeName || "Open resume"}</a></p>}
            <label className="block text-sm font-bold mb-1" htmlFor="resumeUrl">Google Drive resume link</label>
            <input id="resumeUrl" type="url" value={resumeUrl} onChange={(e) => setResumeUrl(e.target.value)} placeholder="https://drive.google.com/file/d/..." className="w-full border rounded-lg p-2 mb-2" />
            <label className="block text-sm font-bold mb-1" htmlFor="resumeName">Resume file name (optional)</label>
            <input id="resumeName" value={resumeName} onChange={(e) => setResumeName(e.target.value)} placeholder="My_Resume.pdf" className="w-full border rounded-lg p-2 mb-2" />
            <label className="block text-sm font-bold mb-1" htmlFor="profileSkills">Skills (comma separated)</label>
            <input id="profileSkills" className="w-full border rounded-lg p-2 mb-3" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, Node.js, MongoDB" />
            <label className="block text-sm font-bold mb-1" htmlFor="profileEducation">Education</label>
            <textarea id="profileEducation" className="w-full border rounded-lg p-2 mb-3" rows="2" value={education} onChange={(e) => setEducation(e.target.value)} placeholder="Degree, college, graduation year" />
            <button type="button" onClick={handleCareerProfileSave} disabled={loading || profileSaving} className="bg-blue-600 text-white font-bold py-2 px-5 rounded hover:bg-blue-700 disabled:opacity-50">{profileSaving ? "Saving..." : "Save career profile & Drive link"}</button>
          </section>

          <div className="profile-action-row">
            <Link to="/userApplication" className="profile-action-btn">
              View Applications
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
