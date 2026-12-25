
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
          setPhoneNumber(
            savedPhone.startsWith("+91")
              ? savedPhone.slice(3)
              : savedPhone
          );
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

      const response = await api.put("/api/profile/me", {
        phoneNumber: cleanPhone,
      });

      const savedPhone = response.data.profile.phoneNumber;

      setPhoneNumber(
        savedPhone.startsWith("+91")
          ? savedPhone.slice(3)
          : savedPhone
      );

      dispatch(
        login({
          ...user,
          phoneNumber: savedPhone,
        })
      );

      toast.success("Mobile number updated successfully!");
    } catch (error) {
      toast.error(
        error.response?.data?.error || "Unable to update mobile number"
      );
    } finally {
      setSaving(false);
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
