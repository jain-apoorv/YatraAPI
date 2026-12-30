import { useEffect, useRef, useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logoutAndReset } from "../store/slices/authSlice";
import { FaChevronDown, FaMoon, FaSignOutAlt, FaSun, FaUser, FaUserCircle } from "react-icons/fa";
import logo from "../assets/yatraNavBar-transparent.png";
import "./Navbar.css";

const roleBadgeStyle = {
  admin: "bg-danger",
  guide: "bg-success",
  trainee: "bg-warning text-dark",
  user: "bg-secondary",
};

const Navbar = ({ darkMode, onToggleDarkMode }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const [menuOpen, setMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const role = user?.role || "user";

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    dispatch(logoutAndReset());
    navigate("/");
  };

  return (
    <nav
      className="navbar navbar-expand-md navbar-light bg-light"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 1020,
        minWidth: "300px",
      }}
    >
      <div
        className="container-fluid"
        style={{ maxWidth: "1200px", margin: "auto" }}
      >
        <Link className="navbar-brand" to="/">
          <img src={logo} alt="Yatra travel booking logo" height={70} />
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarSupportedContent"
          aria-controls="navbarSupportedContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarSupportedContent">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0 d-flex flex-wrap">
            <li className="nav-item">
              <Link
                className={`nav-link ${
                  location.pathname === "/" ? "active" : ""
                }`}
                to="/"
              >
                Home
              </Link>
            </li>
            <li className="nav-item">
              <Link
                className={`nav-link ${
                  location.pathname.startsWith("/tours") ? "active" : ""
                }`}
                to="/tours"
              >
                Tours
              </Link>
            </li>

            {isLoggedIn && role === "admin" && (
              <li className="nav-item">
                <Link
                  className={`nav-link ${
                    location.pathname.startsWith("/admin") ? "active" : ""
                  }`}
                  to="/admin"
                >
                  Admin Dashboard
                </Link>
              </li>
            )}

            {isLoggedIn && role === "guide" && (
              <li className="nav-item">
                <Link
                  className={`nav-link ${
                    location.pathname.startsWith("/guide") ? "active" : ""
                  }`}
                  to="/guide"
                >
                  Guide Dashboard
                </Link>
              </li>
            )}

            {isLoggedIn && role === "trainee" && (
              <li className="nav-item">
                <Link
                  className={`nav-link ${
                    location.pathname.startsWith("/trainee") ? "active" : ""
                  }`}
                  to="/trainee"
                >
                  Trainee Dashboard
                </Link>
              </li>
            )}

            {isLoggedIn && (
              <li className="nav-item">
                <Link
                  className={`nav-link ${
                    location.pathname.startsWith("/bookings") ? "active" : ""
                  }`}
                  to="/bookings"
                >
                  My Bookings
                </Link>
              </li>
            )}

            {isLoggedIn && role === "user" && (
              <li className="nav-item">
                <Link
                  className={`nav-link ${
                    location.pathname.startsWith("/become-guide") ? "active" : ""
                  }`}
                  to="/become-guide"
                >
                  Become a Guide
                </Link>
              </li>
            )}
          </ul>
          <div className="d-flex gap-2">
            {isLoggedIn ? (
              <div className="account-menu-wrap" ref={accountMenuRef}>
                <button
                  type="button"
                  className={`account-menu-toggle ${menuOpen ? "is-open" : ""}`}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label={`Account menu for ${user?.name || "user"}`}
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  {user?.photo ? (
                    <img className="account-avatar" src={user.photo} alt="" />
                  ) : (
                    <FaUserCircle className="account-avatar-icon" aria-hidden="true" />
                  )}
                  <span className="account-name">{user?.name}</span>
                  <FaChevronDown className={`account-chevron ${menuOpen ? "turned" : ""}`} aria-hidden="true" />
                </button>
                {menuOpen && (
                  <div className="account-dropdown" role="menu">
                    <div className="account-dropdown-heading">
                      <span className="account-dropdown-name">{user?.name}</span>
                      <span className="account-dropdown-email">{user?.email}</span>
                      <span className={`badge text-uppercase mt-2 ${roleBadgeStyle[role] || "bg-secondary"}`}>
                        {role}
                      </span>
                    </div>
                    <Link
                      to="/profile"
                      role="menuitem"
                      className={`account-dropdown-item ${location.pathname === "/profile" ? "active" : ""}`}
                      onClick={() => setMenuOpen(false)}
                    >
                      <FaUser aria-hidden="true" /> <span>My Profile</span>
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      className="account-dropdown-item"
                      onClick={onToggleDarkMode}
                    >
                      {darkMode ? <FaSun aria-hidden="true" /> : <FaMoon aria-hidden="true" />}
                      <span>{darkMode ? "Light mode" : "Dark mode"}</span>
                      <span className={`theme-switch ${darkMode ? "enabled" : ""}`} aria-hidden="true"><span /></span>
                    </button>
                    <div className="account-dropdown-divider" />
                    <button type="button" role="menuitem" className="account-dropdown-item logout-item" onClick={handleLogout}>
                      <FaSignOutAlt aria-hidden="true" /> <span>Log out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button
                  className="btn btn-outline-primary"
                  onClick={() => navigate("/login")}
                >
                  Login
                </button>
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => navigate("/signup")}
                >
                  Signup
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
