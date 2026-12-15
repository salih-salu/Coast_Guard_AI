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

  return (
    <nav className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="logo">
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
        </div>

        <div className="nav-actions">
          {currentUser ? (
            <>
              <Link to={dashboardPath} className="btn btn-ghost">
                {currentUser.name}
              </Link>
              <button type="button" className="btn btn-ghost" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-ghost" onClick={onLogin}>
                Login
              </button>
              <button type="button" className="btn btn-primary" onClick={onRegister}>
                Register
              </button>
            </>
          )}
          {!isHomePage && (currentUser?.role || "").toLowerCase() !== "admin" && (
            <button type="button" className="btn btn-sos" onClick={onSOS}>
              SOS
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
