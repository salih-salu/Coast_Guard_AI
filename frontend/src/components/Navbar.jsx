<<<<<<< HEAD
import { Link, useLocation } from "react-router-dom";

function Navbar({ currentUser, onLogin, onRegister, onLogout, onSOS }) {
  const location = useLocation();
  const isHomePage = location.pathname === "/";

  const role = (currentUser?.role || "").toLowerCase();
  const dashboardPath =
    role === "admin"
      ? "/admin"
      : role === "citizen" || role === "user"
        ? "/user"
        : "/volunteer";
=======
import { Link } from "react-router-dom";

function Navbar({ currentUser, onLogin, onRegister, onLogout, onSOS }) {
  // Destination dashboard based on role
  const role = (currentUser?.role || "").toLowerCase();
  const dashboardPath =
    role === "admin" ? "/admin" : role === "citizen" ? "/user" : "/volunteer";
>>>>>>> origin/Salih

  return (
    <nav className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="logo">
<<<<<<< HEAD
          Coast Guard <span>AI</span>
        </Link>

        <div className="nav-links">
          {isHomePage ? (
            <>
              <a href="#about">About</a>
              <a href="#weather">Weather</a>
              <a href="#map">Map</a>
              <a href="#safety">Safety</a>
              <a href="#contacts">Contacts</a>
            </>
          ) : (
            <>
              <Link to="/">Home</Link>
              <a href="/#weather">Weather</a>
              <a href="/#contacts">Contacts</a>
            </>
          )}
=======
          🌊 Coastal Guard <span>AI</span>
        </Link>

        <div className="nav-links">
          <a href="/#weather">Weather</a>
          <a href="/#alerts">Alerts</a>
          <a href="/#contacts">Contacts</a>
>>>>>>> origin/Salih
        </div>

        <div className="nav-actions">
          {currentUser ? (
            <>
<<<<<<< HEAD
              <Link to={dashboardPath} className="btn btn-ghost">
                {currentUser.name}
              </Link>
              <button type="button" className="btn btn-ghost" onClick={onLogout}>
=======
              {/* Displays User Name linking to their Dashboard */}
              <Link to={dashboardPath} className="btn btn-ghost">
                👤 {currentUser.name}
              </Link>
              <button className="btn btn-ghost" onClick={onLogout}>
>>>>>>> origin/Salih
                Logout
              </button>
            </>
          ) : (
            <>
<<<<<<< HEAD
              <button type="button" className="btn btn-ghost" onClick={onLogin}>
                Login
              </button>
              <button type="button" className="btn btn-primary" onClick={onRegister}>
=======
              <button className="btn btn-ghost" onClick={onLogin}>
                Login
              </button>
              <button className="btn btn-primary" onClick={onRegister}>
>>>>>>> origin/Salih
                Register
              </button>
            </>
          )}
<<<<<<< HEAD
          {!isHomePage && (currentUser?.role || "").toLowerCase() !== "admin" && (
            <button type="button" className="btn btn-sos" onClick={onSOS}>
              SOS
=======
          {(currentUser?.role || "").toLowerCase() !== "admin" && (
            <button className="btn btn-sos" onClick={onSOS}>
              🚨 SOS
>>>>>>> origin/Salih
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
