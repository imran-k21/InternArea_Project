import React, { useEffect, useState } from 'react'
import logo from "../../Assets/logo.png"
import './Sidebar.css'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux';
import { selectUser } from '../../Feature/Userslice';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase/firebase';
import api from '../../api';
import { FiBell } from 'react-icons/fi';

function Sidebar() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState("");
  const [profileImageError, setProfileImageError] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const navigate=useNavigate()
  const user=useSelector(selectUser)

  const openSidebar = () => {
    setSidebarOpen(true);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebarOpen]);

  useEffect(() => {
    setProfileImageError(false);
  }, [user?.photo]);
  const loadMobileNotifications = async () => {
    if (!user?.uid) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      setNotificationsLoading(true);
      const [listResponse, countResponse] = await Promise.all([
        api.get("/api/notification?limit=20"),
        api.get("/api/notification/unread-count"),
      ]);
      setNotifications(Array.isArray(listResponse.data) ? listResponse.data : []);
      setUnreadCount(Number(countResponse.data?.count) || 0);
    } catch (error) {
      console.error("Unable to load notifications:", error.response?.data || error.message);
    } finally {
      setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.uid) {
      setNotifications([]);
      setUnreadCount(0);
      setNotificationsOpen(false);
      return undefined;
    }
    loadMobileNotifications();
    const timer = window.setInterval(loadMobileNotifications, 30000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const markMobileNotificationRead = async (notification) => {
    if (!notification || notification.isRead) return;
    try {
      await api.patch(`/api/notification/${notification._id}/read`);
      setNotifications((items) => items.map((item) =>
        item._id === notification._id ? { ...item, isRead: true } : item
      ));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      console.error("Unable to mark notification as read:", error.response?.data || error.message);
    }
  };

  const markAllMobileNotificationsRead = async () => {
    try {
      await api.patch("/api/notification/read-all");
      setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error("Unable to mark all notifications as read:", error.response?.data || error.message);
    }
  };

  const formatMobileNotificationTime = (value) => {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
  };


  const logoutFunction=()=>{
    signOut(auth)
    navigate("/")
    closeSidebar()
  }

  const handleMobileSearch = () => {
    const value = mobileSearch.trim();
    if (!value) return;
    navigate(`/internships?q=${encodeURIComponent(value)}`);
    setMobileSearch("");
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter") {
      handleMobileSearch();
    }
  };

  return (

    <>
      <div className="App2">
        <div className="mobile-topbar">
          <button type="button" className="open-btn" onClick={openSidebar} aria-label="Open menu">
            <i className="bi bi-list"></i>
          </button>

          <Link to="/" className="mobile-logo" onClick={closeSidebar}>
            <img src={logo} alt="InternArea" id='nav2-img'/>
          </Link>

          <div className="mobile-actions">
            {user && (
              <div className="mobile-notification-area">
                <button
                  type="button"
                  className="mobile-notification-trigger"
                  aria-label={`Notifications: ${unreadCount} unread`}
                  aria-expanded={notificationsOpen}
                  onClick={() => {
                    setNotificationsOpen((open) => !open);
                    if (!notificationsOpen) loadMobileNotifications();
                  }}
                >
                  <FiBell size={21} strokeWidth={2.2} aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="mobile-notification-badge">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>
                {notificationsOpen && (
                  <div className="mobile-notification-dropdown">
                    <div className="mobile-notification-header">
                      <strong>Notifications</strong>
                      {unreadCount > 0 && (
                        <button type="button" onClick={markAllMobileNotificationsRead}>Mark all read</button>
                      )}
                    </div>
                    <div className="mobile-notification-list">
                      {notificationsLoading && notifications.length === 0 ? (
                        <p className="mobile-notification-empty">Loading notifications...</p>
                      ) : notifications.length === 0 ? (
                        <p className="mobile-notification-empty">You have no notifications yet.</p>
                      ) : notifications.map((notification) => (
                        <button
                          type="button"
                          key={notification._id}
                          className={`mobile-notification-item ${notification.isRead ? "is-read" : "is-unread"}`}
                          onClick={() => markMobileNotificationRead(notification)}
                        >
                          <span className="mobile-notification-item-title">{notification.title}</span>
                          <span className="mobile-notification-item-message">{notification.message}</span>
                          <span className="mobile-notification-item-time">{formatMobileNotificationTime(notification.createdAt)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            {!user && (
              <Link to="/register" className="mobile-mini-btn">Register</Link>
            )}
          </div>
        </div>

        <div className="search2">
          <button type='button' className='mobile-search-trigger' onClick={handleMobileSearch} aria-label="Search internships">
            <i className="bi bi-search"></i>
          </button>
          <input
            type="search"
            placeholder='Search internships...'
            value={mobileSearch}
            onChange={(e)=>setMobileSearch(e.target.value)}
            onKeyDown={handleSearchKeyDown}
          />
        </div>
      </div>

      <div
        className={`sidebar-overlay ${sidebarOpen ? 'show' : ''}`}
      />

      <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <button
          type="button"
          className="sidebar-close-icon-btn"
          onClick={closeSidebar}
          aria-label="Close sidebar"
        >
          ×
        </button>

        <div className="sidebar-scroll">
          {user ? (
            <div className="sidebar-profile">
              <Link to={"/profile"}>
                {user?.photo && !profileImageError ? (
                  <img
                    className='sidebar-avatar'
                    src={user.photo}
                    alt={user?.name || "Profile"}
                    onError={() => setProfileImageError(true)}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className='sidebar-avatar sidebar-avatar-fallback'>
                    {(user?.name || "U").charAt(0).toUpperCase()}
                  </div>
                )}
              </Link>
              <p className='text-center'>Hi, <span>{user?.name || "User"}</span></p>
            </div>
          ) : (
            <div className="sidebar-card">
              <h4>Welcome to InternArea</h4>
              <p>Login or register to track applications and profile updates.</p>
            </div>
          )}

          <nav className="sidebar-links">
            <Link to="/internships">Internships</Link>
            <Link to="/jobs">Jobs</Link>
            <Link to="/">Home</Link>
            <Link to="/recruiter/login" onClick={closeSidebar}>Recruiter portal</Link>
            <Link to="/adminLogin">Admin Login</Link>
          </nav>

          {user ? (
            <div className="sidebar-card sidebar-actions">
              <Link to={"/userapplication"}>My Applications</Link>
              <Link to={"/profile"}>View Profile</Link>
              <button className='sidebar-logout-btn' onClick={logoutFunction}>Logout <i className="bi bi-box-arrow-right"></i></button>
            </div>
          ) : (
            <div className="sidebar-card sidebar-actions">
              <Link to={"/register"}>Register as Student</Link>
              <Link to="/recruiter/register" onClick={closeSidebar}>Register your company</Link>
            </div>
          )}

          <Link className="sidebar-hire-text" to="/recruiter/login" onClick={closeSidebar}>Hire Talent · Recruiter portal</Link>
        </div>
      </div>
    </>
    
  )
}

export default Sidebar