import React, { useEffect, useRef, useState } from "react";
import logo from "../../Assets/logo.png";
import Sidebar from "./Sidebar";
import "./navbar.css";
import { signInWithPopup, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from "firebase/auth";
import { auth, provider } from "../../firebase/firebase";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { login, selectUser } from "../../Feature/Userslice";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import { FiBell } from "react-icons/fi";
function Navbar() {
  const navigate=useNavigate()
  const dispatch = useDispatch();
  const user=useSelector(selectUser);
  const profileRef = useRef(null);
  const notificationTouchStart = useRef(null);
  const [isDivVisibleForlogin, setDivVisibleForlogin] = useState(false);
  const [isStudent, setStudent] = useState(true);
  const [isDivVisibleForProfile,setDivVisibleForProfile]=useState(false)
  const [searchQuery, setSearchQuery] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [profileImageError, setProfileImageError] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const loadNotifications = async () => {
    if (!user?.uid) {
      setNotifications([]);
      setUnreadNotificationCount(0);
      return;
    }
    try {
      setNotificationsLoading(true);
      const [response, unreadResponse] = await Promise.all([
        api.get("/api/notification?limit=20"),
        api.get("/api/notification/unread-count"),
      ]);
      setNotifications(Array.isArray(response.data) ? response.data : []);
      setUnreadNotificationCount(Number(unreadResponse.data?.count) || 0);
    } catch (error) {
      console.error("Unable to load notifications:", error.response?.data || error.message);
    } finally {
      setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.uid) {
      setNotifications([]);
      setUnreadNotificationCount(0);
      setIsNotificationsOpen(false);
      return undefined;
    }

    loadNotifications();
    const intervalId = window.setInterval(loadNotifications, 30000);
    return () => window.clearInterval(intervalId);
    // loadNotifications uses the current authenticated user from Redux.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const markNotificationRead = async (notification) => {
    if (!notification || notification.isRead) return;
    try {
      await api.patch(`/api/notification/${notification._id}/read`);
      setNotifications((current) =>
        current.map((item) => item._id === notification._id
          ? { ...item, isRead: true, readAt: new Date().toISOString() }
          : item)
      );
      setUnreadNotificationCount((count) => Math.max(0, count - 1));
    } catch (error) {
      console.error("Unable to mark notification as read:", error.response?.data || error.message);
    }
  };

  const dismissNotification = async (notification) => {
    try {
      await api.delete(`/api/notification/${notification._id}`);
      setNotifications((current) => current.filter((item) => item._id !== notification._id));
      if (!notification.isRead) setUnreadNotificationCount((count) => Math.max(0, count - 1));
    } catch (error) {
      console.error("Unable to dismiss notification:", error.response?.data || error.message);
    }
  };

  const handleNotificationTouchEnd = (notification, event) => {
    const startX = notificationTouchStart.current;
    notificationTouchStart.current = null;
    if (startX === null || startX === undefined) return;
    const deltaX = event.changedTouches?.[0]?.clientX - startX;
    if (deltaX < -55) dismissNotification(notification);
    else if (deltaX > 55) markNotificationRead(notification);
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.patch("/api/notification/read-all");
      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true, readAt: new Date().toISOString() }))
      );
      setUnreadNotificationCount(0);
    } catch (error) {
      console.error("Unable to mark all notifications as read:", error.response?.data || error.message);
    }
  };

  const formatNotificationTime = (value) => {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
  };

  const loginFunction = () => {
    signInWithPopup(auth, provider)
      .then((res) => {
        console.log(res);
        const loggedInUser = res?.user;
        const providerInfo = loggedInUser?.providerData?.[0] || {};
        dispatch(login({
          uid: loggedInUser?.uid,
          photo: loggedInUser?.photoURL || providerInfo.photoURL || "",
          name: loggedInUser?.displayName || providerInfo.displayName || "User",
          email: loggedInUser?.email || providerInfo.email || "",
          phoneNumber: loggedInUser?.phoneNumber || "",
        }));
      })
      .catch((err) => {
        console.log(err);
      })
      .finally(() => {
        setDivVisibleForlogin(false)
      });
  };
  const resetLoginPassword = async () => {
    if (!loginEmail.trim()) {
      alert("Enter your email address first.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, loginEmail.trim());
      alert("Password reset email sent.");
    } catch (error) {
      alert(error.message || "Unable to send password reset email");
    }
  };

  const loginWithEmail = async () => {
    if (!loginEmail.trim() || !loginPassword) {
      alert("Enter your email and password.");
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      setDivVisibleForlogin(false);
      setLoginPassword("");
    } catch (error) {
      alert(error.message || "Unable to log in");
    }
  };

  const showLogin = () => {
    setDivVisibleForlogin(true);
  };
  const closeLogin = () => {
    setDivVisibleForlogin(false);
  };
  const setTrueForStudent = () => {
    setStudent(false);
  };
  const setFalseForStudent = () => {
    setStudent(true);
  };
  const toggleProfileDropdown = () => {
    setDivVisibleForProfile((prev) => !prev);
  };

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setDivVisibleForProfile(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  useEffect(() => {
    setProfileImageError(false);
  }, [user?.photo]);
  const logoutFunction = async () => {
    try {
      await signOut(auth);
      window.sessionStorage.removeItem("internarea_admin_token");
      navigate("/");
    } catch (error) {
      console.error("Unable to sign out:", error);
    }
  };

  const handleGlobalSearch = () => {
    const value = searchQuery.trim();
    if (!value) return;
    navigate(`/internships?q=${encodeURIComponent(value)}`);
    setSearchQuery("");
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter") {
      handleGlobalSearch();
    }
  };

  return (
    <div>
      <nav className="nav1">
        <ul>
          <div className="img">
           <Link to={"/"}> <img src={logo} alt="" srcSet="" /></Link>
          </div>
          <div className="elem">

            <Link to={"/internships"}><p id="int" className="">InternShips</p></Link>
            <Link to={"/jobs"}><p>Jobs</p></Link>
            <Link to={"/recruiter/dashboard"}><p>For Recruiters</p></Link>
          </div>
          <div className="search">
            <button
              type="button"
              className="search-trigger"
              onClick={handleGlobalSearch}
              aria-label="Search internships"
            >
              <i class="bi bi-search"></i>
            </button>
            <input
              type="text"
              placeholder="Search internships..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
          </div>
          {
            user?(
              <>
                <div className="notification-area">
                  <button
                    type="button"
                    className="notification-trigger"
                    aria-label={`Notifications: ${unreadNotificationCount} unread`}
                    aria-expanded={isNotificationsOpen}
                    onClick={() => {
                      setIsNotificationsOpen((open) => !open);
                      if (!isNotificationsOpen) loadNotifications();
                    }}
                  >
                    <FiBell size={21} strokeWidth={2.2} aria-hidden="true" />
                    {unreadNotificationCount > 0 && (
                      <span className="notification-badge">
                        {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                      </span>
                    )}
                  </button>

                  {isNotificationsOpen && (
                    <div className="notification-dropdown">
                      <div className="notification-header">
                        <strong>Notifications</strong>
                        {unreadNotificationCount > 0 && (
                          <button type="button" onClick={markAllNotificationsRead}>
                            Mark all read
                          </button>
                        )}
                      </div>
                      <p className="notification-swipe-hint">Swipe right to mark as read · swipe left to dismiss</p>
                      <div className="notification-list">
                        {notificationsLoading && notifications.length === 0 ? (
                          <p className="notification-empty">Loading notifications...</p>
                        ) : notifications.length === 0 ? (
                          <p className="notification-empty">You have no notifications yet.</p>
                        ) : notifications.map((notification) => (
                          <button
                            type="button"
                            key={notification._id}
                            className={`notification-item ${notification.isRead ? "is-read" : "is-unread"}`}
                            onClick={() => markNotificationRead(notification)}
                            onTouchStart={(event) => { notificationTouchStart.current = event.touches?.[0]?.clientX; }}
                            onTouchEnd={(event) => handleNotificationTouchEnd(notification, event)}
                            title="Swipe right to mark read · swipe left to dismiss"
                          >
                            <span className="notification-item-title">{notification.title}</span>
                            <span className="notification-item-message">{notification.message}</span>
                            <span className="notification-item-time">
                              {formatNotificationTime(notification.createdAt)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="Profile" ref={profileRef}>
                  <button type="button" className="profile-trigger" onClick={toggleProfileDropdown}>
                    {user?.photo && !profileImageError ? (
                      <img
                        src={user.photo}
                        alt={user?.name || "Profile"}
                        className="rounded-full w-12"
                        id="picpro"
                        onError={() => setProfileImageError(true)}
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="avatar-fallback">{(user?.name || "U").charAt(0).toUpperCase()}</div>
                    )}
                    <i className={`bi ${isDivVisibleForProfile ? "bi-caret-up-fill" : "bi-caret-down-fill"}`} id="ico3"></i>
                  </button>

                  {isDivVisibleForProfile &&(
                    <div className="profile-dropdown shadow-sm">
                        <p className='font-bold'>{user?.name || "User"}</p>
                        <p className='font-medium'>{user?.email || "No email"}</p>
                        <Link className="profile-link" to={"/profile"} onClick={() => setDivVisibleForProfile(false)}>
                          View Profile
                        </Link>
                    </div>
                  )}
                </div>
              </>
            ):(
              <div className="auth">
            <button className="btn1" type="button" onClick={() => navigate("/login")}>
              Login
            </button>
            <button className="btn2"><Link  to="/register">Register</Link></button>
          </div>
            )
          }
          {user?(
        <>
        <button className='bt-log' id='bt' onClick={logoutFunction}>LogOut <i class="bi bi-box-arrow-right"></i></button>
        </>
    ):(
        <>
            

    <div className="admin">
     <Link to={"/adminLogin"}><button>Admin</button></Link>
    </div>
        </>
    )
  }
        </ul>
      </nav>
      <div className="navbar-spacer" />

      <div className="login">
        {isDivVisibleForlogin && (
          <>
            <button id="cross" onClick={closeLogin}>
              <i class="bi bi-x"></i>
            </button>
            <h5 id="state" className="mb-4 justify-center text-center">
              <span
                id="Sign-in"
                style={{ cursor: "pointer" }}
                className={`auth-tab ${isStudent ? "active" : ""}`}
                onClick={setFalseForStudent}
              >
                Student
              </span>
              &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;
              <span
                id="join-in"
                style={{ cursor: "pointer" }}
                className={`auth-tab ${isStudent ? "active" : ""}`}
                onClick={setTrueForStudent}
              >
                Employee and T&P
              </span>
            </h5>
            {isStudent ? (
              <>
                <div className="py-6">
                  <div className="flex bg-white rounded-lg justify-center overflow-hidden mx-auto max-w-sm lg:max-w-4xl ">
                    <div className="w-full p-8 lg:w-1/2">
                      <p
                        onClick={loginFunction}
                        className="flex items-center h-9 justify-center mt-4 text-white bg-slate-100 rounded-lg hover:bg-gray-100"
                      >
                        <div className="px-4 py-3">
                          <svg class="h-6 w-6" viewBox="0 0 40 40">
                            <path
                              d="M36.3425 16.7358H35V16.6667H20V23.3333H29.4192C28.045 27.2142 24.3525 30 20 30C14.4775 30 10 25.5225 10 20C10 14.4775 14.4775 9.99999 20 9.99999C22.5492 9.99999 24.8683 10.9617 26.6342 12.5325L31.3483 7.81833C28.3717 5.04416 24.39 3.33333 20 3.33333C10.7958 3.33333 3.33335 10.7958 3.33335 20C3.33335 29.2042 10.7958 36.6667 20 36.6667C29.2042 36.6667 36.6667 29.2042 36.6667 20C36.6667 18.8825 36.5517 17.7917 36.3425 16.7358Z"
                              fill="#FFC107"
                            />
                            <path
                              d="M5.25497 12.2425L10.7308 16.2583C12.2125 12.59 15.8008 9.99999 20 9.99999C22.5491 9.99999 24.8683 10.9617 26.6341 12.5325L31.3483 7.81833C28.3716 5.04416 24.39 3.33333 20 3.33333C13.5983 3.33333 8.04663 6.94749 5.25497 12.2425Z"
                              fill="#FF3D00"
                            />
                            <path
                              d="M20 36.6667C24.305 36.6667 28.2167 35.0192 31.1742 32.34L26.0159 27.975C24.3425 29.2425 22.2625 30 20 30C15.665 30 11.9842 27.2359 10.5975 23.3784L5.16254 27.5659C7.92087 32.9634 13.5225 36.6667 20 36.6667Z"
                              fill="#4CAF50"
                            />
                            <path
                              d="M36.3425 16.7358H35V16.6667H20V23.3333H29.4192C28.7592 25.1975 27.56 26.805 26.0133 27.9758C26.0142 27.975 26.015 27.975 26.0158 27.9742L31.1742 32.3392C30.8092 32.6708 36.6667 28.3333 36.6667 20C36.6667 18.8825 36.5517 17.7917 36.3425 16.7358Z"
                              fill="#1976D2"
                            />
                          </svg>
                        </div>
                        <h4 className="text-gray-500">Login With Google</h4>
                      </p>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="border-b- w-1/5 lg:w-1/4"></span>
                        <p className="text-gray-500 text sm font-bold mb-2">
                          or
                        </p>
                        <span className="border-b- w-1/5 lg:w-1/4"></span>
                      </div>
                      <div class="mt-4">
                        <label class="block text-gray-700 text-sm font-bold mb-2">
                          Email{" "}
                        </label>
                        <input
                          class=" text-gray-700 focus:outline-none focus:shadow-outline border border-gray-300 rounded py-2 px-4 block w-full appearance-none"
                          type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="john@example.com"
                        />
                      </div>
                      <div class="mt-4">
                        <div class="flex justify-between">
                          <label class="block text-gray-700 text-sm font-bold mb-2">
                            Password
                          </label>
                          <button type="button" onClick={resetLoginPassword} className="text-xs text-blue-500">
                            Forget Password?
                          </button>
                        </div>
                        <input
                          class=" text-gray-700 focus:outline-none focus:shadow-outline border border-gray-300 rounded py-2 px-4 block w-full appearance-none"
                          placeholder="Must be at least 6 characters" type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)}
                        />
                      </div>
                      <div className="mt-8">
                        <button type="button" onClick={loginWithEmail} className="btn3 bg-blue-500 h-9 text-white font-bold py-2 px-4 w-full rounded hover:bg-blue-600">
                          Login
                        </button>
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <p className="text-sm">
                          New to InternArea? Register(
                          <span
                            className="text-blue-500 cursor-pointer"
                            onClick={closeLogin}
                          >
                            Student
                          </span>
                          /
                          <span
                            className="text-blue-500 cursor-pointer"
                            onClick={closeLogin}
                          >
                            Company
                          </span>
                          ){" "}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="flex bg-white rounded-lg justify-center overflow-hidden mx-auto max-w-sm lg:max-w-4xl">
                  <div className="w-full p-8 lg:w-1/2">
                    <div class="mt-4">
                      <label class="block text-gray-700 text-sm font-bold mb-2">
                        Email{" "}
                      </label>
                      <input
                        class=" text-gray-700 focus:outline-none focus:shadow-outline border border-gray-300 rounded py-2 px-4 block w-full appearance-none"
                        type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="john@example.com"
                      />
                    </div>
                    <div class="mt-4">
                      <div class="flex justify-between">
                        <label class="block text-gray-700 text-sm font-bold mb-2">
                          Password
                        </label>
                        <button type="button" onClick={resetLoginPassword} className="text-xs text-blue-500">
                          Forget Password?
                        </button>
                      </div>
                      <input
                        class=" text-gray-700 focus:outline-none focus:shadow-outline border border-gray-300 rounded py-2 px-4 block w-full appearance-none"
                        placeholder="Must be at least 6 characters" type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)}
                      />
                    </div>
                    <div className="mt-8">
                      <button type="button" onClick={loginWithEmail} className="btn3 bg-blue-500 h-9 text-white font-bold py-2 px-4 w-full rounded hover:bg-blue-600">
                        Login
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <p className="text-sm">
                        New to InternArea? Register(
                        <span
                          className="text-blue-500 cursor-pointer"
                          onClick={closeLogin}
                        >
                          Student
                        </span>
                        /
                        <span
                          className="text-blue-500 cursor-pointer"
                          onClick={closeLogin}
                        >
                          Company
                        </span>
                        ){" "}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}

      </div>


      <Sidebar />
    </div>
  );
}

export default Navbar;
