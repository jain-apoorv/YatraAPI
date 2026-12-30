import { useNavigate, Link, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logoutAndReset } from "../store/slices/authSlice";
import logo from "../assets/yatraNavBar.png";

const roleBadgeStyle = {
  admin: "bg-danger",
  guide: "bg-success",
  trainee: "bg-warning text-dark",
  user: "bg-secondary",
};

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user, isLoggedIn } = useSelector((state) => state.auth);
  const role = user?.role || "user";

  const handleLogout = () => {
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

            {isLoggedIn && (role === "user" || role === "trainee") && (
              <li className="nav-item">
                <Link
                  className={`nav-link ${
                    location.pathname.startsWith("/bookings") ? "active" : ""
                  }`}
                  to="/bookings"
                >
                  MyBookings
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
              <div className="d-flex align-items-center gap-2">
                <span className="navbar-text">Welcome, {user?.name}</span>
                <span
                  className={`badge text-uppercase ${
                    roleBadgeStyle[role] || "bg-secondary"
                  }`}
                >
                  {role}
                </span>
                <button
                  className="btn btn-outline-danger ms-2"
                  onClick={handleLogout}
                >
                  Logout
                </button>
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
