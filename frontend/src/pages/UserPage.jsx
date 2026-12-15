import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAlerts, getContacts, getSOSAlerts } from "../services/api";
import { contacts as defaultContacts } from "../data/contacts";
import WeatherCard from "../components/WeatherCard";

function UserPage({ onLogout, onSOS }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [contactsList, setContactsList] = useState(defaultContacts);
  const [localAlerts, setLocalAlerts] = useState([]);
  const [mySOSList, setMySOSList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let parsed = null;

    try {
      const savedUser = localStorage.getItem("user");
      if (!savedUser) {
        navigate("/");
        return;
      }
      parsed = JSON.parse(savedUser);
      setUser(parsed);
    } catch {
      localStorage.removeItem("user");
      navigate("/");
      return;
    }

    const loadDashboardData = async () => {
      try {
        const [aRes, cRes] = await Promise.allSettled([getAlerts(), getContacts()]);

        if (aRes.status === "fulfilled" && Array.isArray(aRes.value?.data)) {
          setLocalAlerts(aRes.value.data.slice(0, 3));
        }

        if (cRes.status === "fulfilled" && Array.isArray(cRes.value?.data) && cRes.value.data.length > 0) {
          const mapped = cRes.value.data.map((c) => ({
            name: c.organization || c.name,
            number: c.phone || c.alternate_phone,
            icon: c.category === "Medical" ? "🚑" : c.category === "Police" ? "👮" : "⚓",
          }));
          setContactsList(mapped);
        }
      } catch (err) {
        console.warn("User dashboard data load error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();

    const fetchSOSStatus = () => {
      const userPhone = parsed?.phone || "";
      const userEmail = parsed?.email || "";
      if (!userPhone && !userEmail) {
        setMySOSList([]);
        return;
      }

      getSOSAlerts(userPhone, userEmail)
        .then((res) => {
          if (Array.isArray(res?.data)) setMySOSList(res.data);
        })
        .catch(() => { });
    };

    fetchSOSStatus();
    const sosTimer = setInterval(fetchSOSStatus, 4000);
    return () => clearInterval(sosTimer);
  }, [navigate]);

  const handleLogout = () => {
    if (onLogout) onLogout();
    else {
      localStorage.removeItem("user");
      navigate("/");
    }
  };

  if (loading || !user) {
    return (
      <div className="container" style={{ padding: "80px 24px", textAlign: "center" }}>
<<<<<<< HEAD
        <p className="message">Loading your coast safety dashboard…</p>
=======
        <p className="message">Loading your coastal safety dashboard…</p>
>>>>>>> origin/Salih
      </div>
    );
  }

  const isFisherman = (user.user_type || "").toLowerCase() === "fisherman";
  const displayName = user.name || user.full_name || "User";

  return (
    <div
      className="container user-page-container"
      style={{ padding: "20px 20px 72px", position: "relative", maxWidth: 1200, margin: "0 auto" }}
    >
      {/* ─── SLIDE-OUT DRAWER ─────────────────────────────────────────────── */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
<<<<<<< HEAD
          className="drawer-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="drawer-panel"
=======
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            backdropFilter: "blur(8px)",
            zIndex: 1000,
            display: "flex",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(340px, 88vw)",
              height: "100%",
              background: "#0a1628",
              borderRight: "1px solid rgba(148,163,184,0.12)",
              padding: "28px 22px",
              boxShadow: "8px 0 40px rgba(0,0,0,0.5)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              overflowY: "auto",
              animation: "drawerSlideIn 0.22s ease-out",
            }}
>>>>>>> origin/Salih
          >
            <div>
              {/* Drawer header */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 24,
                  paddingBottom: 16,
<<<<<<< HEAD
                  borderBottom: "1px solid var(--line)",
                }}
              >
                <span style={{ fontSize: 16, fontWeight: 700, color: "var(--accent)", letterSpacing: "0.02em", fontFamily: "var(--font-display)" }}>
                  Citizen Directory & Profile
=======
                  borderBottom: "1px solid rgba(148,163,184,0.12)",
                }}
              >
                <span style={{ fontSize: 15, fontWeight: 600, color: "var(--accent)", letterSpacing: "0.02em" }}>
                  Profile & Directory
>>>>>>> origin/Salih
                </span>
                <button
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "var(--muted)",
                    fontSize: 20,
                    cursor: "pointer",
                    padding: "4px 8px",
                    lineHeight: 1,
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Profile card */}
              <div
<<<<<<< HEAD
                className="glass"
                style={{
                  padding: "20px 18px",
                  marginBottom: 24,
                  background: "rgba(3, 26, 24, 0.65)",
=======
                style={{
                  background: "rgba(15, 23, 42, 0.6)",
                  border: "1px solid rgba(148,163,184,0.12)",
                  borderRadius: 16,
                  padding: "20px 18px",
                  marginBottom: 28,
>>>>>>> origin/Salih
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 14,
<<<<<<< HEAD
                    background: "rgba(98, 214, 189, 0.16)",
=======
                    background: "rgba(34, 211, 238, 0.12)",
>>>>>>> origin/Salih
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 22,
                    marginBottom: 14,
<<<<<<< HEAD
                    border: "1px solid rgba(98, 214, 189, 0.3)",
=======
>>>>>>> origin/Salih
                  }}
                >
                  👤
                </div>
<<<<<<< HEAD
                <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 700, color: "var(--text)" }}>{displayName}</h3>
                <span
                  style={{
                    fontSize: 11.5,
                    padding: "4px 12px",
                    borderRadius: 999,
                    background: isFisherman ? "rgba(98, 214, 189, 0.18)" : "rgba(227, 181, 122, 0.18)",
                    color: isFisherman ? "var(--accent-aqua)" : "var(--accent)",
                    border: isFisherman ? "1px solid rgba(98, 214, 189, 0.35)" : "1px solid rgba(227, 181, 122, 0.35)",
                    fontWeight: 700,
=======
                <h3 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 650 }}>{displayName}</h3>
                <span
                  style={{
                    fontSize: 11,
                    padding: "3px 10px",
                    borderRadius: 999,
                    background: isFisherman ? "rgba(2, 132, 199, 0.2)" : "rgba(13, 148, 136, 0.2)",
                    color: isFisherman ? "#38bdf8" : "#2dd4bf",
                    fontWeight: 600,
>>>>>>> origin/Salih
                    letterSpacing: "0.03em",
                    display: "inline-block",
                    marginBottom: 14,
                  }}
                >
<<<<<<< HEAD
                  {isFisherman ? "Registered Marine Fisherman" : "Coast Resident"}
=======
                  {isFisherman ? "Registered Fisherman" : "Coastal Resident"}
>>>>>>> origin/Salih
                </span>

                <div style={{ fontSize: 13, color: "var(--muted)", display: "flex", flexDirection: "column", gap: 8 }}>
                  <div>
<<<<<<< HEAD
                    District · <b style={{ color: "var(--text)", fontWeight: 600 }}>{user.location || "Kerala Coast"}</b>
=======
                    District · <b style={{ color: "var(--text)", fontWeight: 550 }}>{user.location || "Kerala Coast"}</b>
>>>>>>> origin/Salih
                  </div>
                  <div style={{ wordBreak: "break-all" }}>
                    {user.email}
                  </div>
                  <div>{user.phone || "Phone not set"}</div>
                </div>
              </div>

              {/* Emergency contacts */}
              <div>
                <h4
                  style={{
                    fontSize: 12,
<<<<<<< HEAD
                    fontWeight: 700,
                    color: "var(--muted-soft)",
=======
                    fontWeight: 650,
                    color: "var(--muted)",
>>>>>>> origin/Salih
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    marginBottom: 12,
                  }}
                >
                  Emergency Helplines
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {contactsList.slice(0, 6).map((c, i) => (
                    <a
                      key={(c.name || "contact") + i}
                      href={`tel:${c.number}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: "12px 14px",
<<<<<<< HEAD
                        background: "rgba(6, 48, 44, 0.5)",
                        borderRadius: 12,
                        border: "1px solid var(--line)",
                        color: "var(--text)",
                        textDecoration: "none",
                        fontSize: 13,
                        transition: "all 0.15s ease",
=======
                        background: "rgba(15, 23, 42, 0.5)",
                        borderRadius: 12,
                        border: "1px solid rgba(148,163,184,0.1)",
                        color: "var(--text)",
                        textDecoration: "none",
                        fontSize: 13,
                        transition: "border-color 0.15s",
>>>>>>> origin/Salih
                      }}
                    >
                      <span style={{ fontSize: 18, width: 24, textAlign: "center" }}>{c.icon || "📞"}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {c.name}
                        </div>
<<<<<<< HEAD
                        <small style={{ color: "var(--accent-aqua)", fontSize: 12, fontWeight: 700 }}>{c.number}</small>
=======
                        <small style={{ color: "var(--accent)", fontSize: 12 }}>{c.number}</small>
>>>>>>> origin/Salih
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Logout */}
<<<<<<< HEAD
            <div style={{ paddingTop: 20, borderTop: "1px solid var(--line)", marginTop: 24 }}>
              <button
                className="btn btn-ghost full"
                onClick={handleLogout}
                style={{ width: "100%", justifyContent: "center", fontWeight: 600 }}
=======
            <div style={{ paddingTop: 20, borderTop: "1px solid rgba(148,163,184,0.12)", marginTop: 24 }}>
              <button
                className="btn btn-ghost full"
                onClick={handleLogout}
                style={{ width: "100%", justifyContent: "center", fontWeight: 550 }}
>>>>>>> origin/Salih
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── TOP BAR ──────────────────────────────────────────────────────── */}
<<<<<<< HEAD
      <header className="portal-header-bar">
=======
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 28,
          gap: 16,
          flexWrap: "wrap",
        }}
      >
>>>>>>> origin/Salih
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
<<<<<<< HEAD
            className="btn btn-ghost"
            style={{
              padding: "9px 15px",
              borderRadius: 12,
              gap: 8,
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            <span style={{ fontSize: 16 }}>☰</span>
            Menu
          </button>

          <div className="title-group">
            <h1 style={{ fontSize: 22, margin: 0 }}>
              Hi, <span className="highlight">{displayName}</span>
            </h1>
            <p className="muted" style={{ fontSize: 13, margin: "2px 0 0" }}>
              📍 {user.location || "Kerala Coast"} · {isFisherman ? "Registered Fisherman" : "Coast Resident"}
=======
            style={{
              background: "var(--card)",
              border: "1px solid var(--line)",
              color: "var(--text)",
              padding: "10px 14px",
              borderRadius: 12,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 14,
              fontWeight: 600,
              boxShadow: "var(--shadow)",
            }}
          >
            <span style={{ fontSize: 15 }}>☰</span>
            Menu
          </button>

          <div>
            <h1 style={{ fontSize: 20, margin: 0, fontWeight: 700, letterSpacing: "-0.02em" }}>
              Hi, <span style={{ color: "var(--accent)" }}>{displayName}</span>
            </h1>
            <p className="muted" style={{ fontSize: 13, margin: "3px 0 0" }}>
              {user.location || "Kerala Coast"} · {isFisherman ? "Fisherman" : "Resident"}
>>>>>>> origin/Salih
            </p>
          </div>
        </div>

        <button
          className="btn btn-sos"
          onClick={onSOS}
          style={{
<<<<<<< HEAD
            padding: "10px 22px",
            fontSize: 14,
            fontWeight: 700,
            borderRadius: 12,
          }}
        >
          🚨 Emergency SOS
=======
            padding: "10px 20px",
            fontSize: 13.5,
            fontWeight: 700,
            letterSpacing: "0.02em",
            borderRadius: 12,
          }}
        >
          Emergency SOS
>>>>>>> origin/Salih
        </button>
      </header>

      {/* ─── MAIN GRID ────────────────────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: 24,
          marginBottom: 32,
          alignItems: "stretch",
        }}
      >
        {/* Weather */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <WeatherCard title="Real-Time Marine Conditions" />
        </div>

        {/* Safety guidelines */}
        <section style={{ display: "flex", flexDirection: "column" }}>
          <div className="section-header" style={{ marginBottom: 12 }}>
            <h2 className="section-title" style={{ fontSize: 16, fontWeight: 650, margin: 0 }}>
<<<<<<< HEAD
              {isFisherman ? "Seafarer Safety Guidelines" : "Coast Resident Precautions"}
=======
              {isFisherman ? "Seafarer Safety Guidelines" : "Coastal Resident Precautions"}
>>>>>>> origin/Salih
            </h2>
          </div>

          <div
            style={{
              background: "var(--card)",
              border: "1px solid var(--line)",
              borderRadius: 16,
              padding: "22px 24px",
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "var(--shadow)",
            }}
          >
            <ul
              style={{
                paddingLeft: 18,
                color: "var(--muted)",
                lineHeight: 1.85,
                fontSize: 14,
                margin: 0,
              }}
            >
              {isFisherman ? (
                <>
                  <li>Keep VHF marine radio tuned to Channel 16 at all times.</li>
                  <li>Check wave heights before crossing harbour mouths and bars.</li>
                  <li>Ensure DAT and lifejackets are onboard and functional.</li>
                  <li>Do not venture beyond 12 NM during red/orange surge alerts.</li>
                </>
              ) : (
                <>
                  <li>Keep important documents in waterproof bags during monsoon surge.</li>
                  <li>Identify your nearest designated cyclone / flood relief shelter.</li>
                  <li>Stay clear of shorelines, groynes and breakwaters at high tide.</li>
                  <li>Report tidal flooding or breached sea walls to the local ward member.</li>
                </>
              )}
            </ul>

            <div
              style={{
                marginTop: 20,
                paddingTop: 14,
                borderTop: "1px solid var(--line)",
              }}
            >
              <p className="muted" style={{ margin: 0, fontSize: 13 }}>
                Immediate coast assistance ·{" "}
                <b style={{ color: "var(--accent)" }}>MRCC 1554</b>
              </p>
            </div>
          </div>
        </section>
      </div>

<<<<<<< HEAD
      {/* ─── LIVE RESCUE STATUS (BOTTOM SECTION) ───────────────────────────── */}
      {mySOSList.length > 0 && (
        <section
          className="glass"
          style={{
            marginTop: 36,
            border: "1px solid rgba(56, 189, 248, 0.28)",
            borderTop: "4px solid #ef4444",
            background: "linear-gradient(135deg, #061826 0%, #0b2538 100%)",
            boxShadow: "0 16px 38px rgba(2, 12, 24, 0.45)",
            color: "#f8fafc",
=======
      {/* ─── LOCAL ALERTS ─────────────────────────────────────────────────── */}
      <section>
        <div className="section-header" style={{ marginBottom: 14 }}>
          <h2 className="section-title" style={{ fontSize: 16, fontWeight: 650, margin: 0 }}>
            Recent Coastal Advisories
          </h2>
        </div>

        {localAlerts.length > 0 ? (
          <div className="alert-grid">
            {localAlerts.map((a) => {
              const riskKey = (a.alert_level || a.risk || "medium").toLowerCase();
              return (
                <div key={a.alert_id || a.id} className={`alert-card ${riskKey}`}>
                  <div className="alert-top">
                    <h4>📍 {a.affected_district || a.location || "Coastal Kerala"}</h4>
                    <span className={`risk ${riskKey}`}>
                      {(a.alert_level || a.risk || "MEDIUM").toUpperCase()}
                    </span>
                  </div>
                  <p>{a.title || a.type || a.description}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              background: "var(--card)",
              padding: "22px 24px",
              borderRadius: 14,
              border: "1px solid var(--line)",
            }}
          >
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              No critical coastal alerts currently issued for your region. Sea conditions are within normal limits.
            </p>
          </div>
        )}
      </section>

      {/* ─── LIVE RESCUE STATUS (BOTTOM SECTION) ───────────────────────────── */}
      {mySOSList.length > 0 && (
        <section
          style={{
            background: "linear-gradient(160deg, rgba(239,68,68,0.07) 0%, rgba(15,23,42,0.85) 100%)",
            border: "1px solid rgba(239,68,68,0.25)",
            borderRadius: 18,
            padding: "22px 24px",
            marginTop: 32,
            boxShadow: "0 10px 32px rgba(0,0,0,0.25)",
>>>>>>> origin/Salih
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
<<<<<<< HEAD
              alignItems: "center",
              marginBottom: 20,
              flexWrap: "wrap",
              gap: 12,
              paddingBottom: 14,
              borderBottom: "1px solid rgba(148, 163, 184, 0.22)",
            }}
          >
            <div>
              <h2 className="section-title" style={{ margin: 0, fontSize: 19, display: "flex", alignItems: "center", gap: 10, color: "#ffffff" }}>
                <span>🚨</span> Live Rescue Status
              </h2>
            </div>
            <span
              className="badge-on-duty"
              style={{
                fontSize: 12,
                padding: "6px 14px",
                background: "rgba(16, 185, 129, 0.18)",
                color: "#34d399",
                border: "1px solid rgba(52, 211, 153, 0.45)",
              }}
            >
              ● LIVE BEACON ACTIVE
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
=======
              alignItems: "flex-start",
              marginBottom: 18,
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 650 }}>Live Rescue Status</h2>
              <p className="muted" style={{ fontSize: 12.5, margin: "4px 0 0" }}>
                Real-time tracking of your emergency request
              </p>
            </div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: "5px 12px",
                borderRadius: 999,
                background: "rgba(34,211,238,0.12)",
                color: "var(--accent)",
                letterSpacing: "0.04em",
              }}
            >
              LIVE
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
>>>>>>> origin/Salih
            {mySOSList.slice(0, 3).map((sos) => {
              const status = sos.status || "";
              const isReported = ["reported", "in_progress", "verified", "resolved"].includes(status);
              const isDispatched = ["in_progress", "verified", "resolved"].includes(status);
              const isConfirmed = ["verified", "resolved"].includes(status);
              const isResolved = status === "resolved";

              const steps = [
                { label: "SOS Sent", sub: "Delivered", active: isReported, icon: "1" },
                { label: "Admin Accepted", sub: isDispatched ? "Dispatched" : "Awaiting", active: isDispatched, icon: "2" },
                { label: "Volunteer", sub: isConfirmed ? "On site" : "Awaiting", active: isConfirmed, icon: "3" },
<<<<<<< HEAD
                { label: "Resolved", sub: isResolved ? "" : "In progress", active: isResolved, icon: "4" },
=======
                { label: "Resolved", sub: isResolved ? "Safe" : "In progress", active: isResolved, icon: "4" },
>>>>>>> origin/Salih
              ];

              return (
                <div
                  key={sos.incident_id}
                  style={{
<<<<<<< HEAD
                    background: "rgba(15, 36, 56, 0.92)",
                    border: "1px solid rgba(56, 189, 248, 0.22)",
                    borderRadius: "var(--radius-sm)",
                    padding: "18px 20px",
                    borderLeft: `4px solid ${isResolved
                      ? "#34d399"
                      : isConfirmed
                        ? "#38bdf8"
                        : isDispatched
                          ? "#f97316"
                          : "#ef4444"
                      }`,
                    boxShadow: "0 8px 24px rgba(2, 12, 24, 0.35)",
=======
                    background: "rgba(15,23,42,0.7)",
                    border: "1px solid rgba(148,163,184,0.12)",
                    borderRadius: 14,
                    padding: "16px 18px",
                    borderLeft: `4px solid ${
                      isResolved
                        ? "var(--low)"
                        : isConfirmed
                        ? "var(--accent)"
                        : isDispatched
                        ? "var(--medium)"
                        : "var(--high)"
                    }`,
>>>>>>> origin/Salih
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 14,
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
<<<<<<< HEAD
                    <b style={{ fontSize: 15, color: "#ffffff" }}>
                      Incident #{sos.incident_id} · 📍 {sos.place} ({sos.district})
                    </b>
                    <small style={{ fontSize: 12.5, color: "#94a3b8" }}>
                      🕒 Reported: {new Date(sos.reported_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
=======
                    <b style={{ fontSize: 14 }}>
                      Incident #{sos.incident_id} · {sos.place} ({sos.district})
                    </b>
                    <small className="muted" style={{ fontSize: 12 }}>
                      {new Date(sos.reported_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
>>>>>>> origin/Salih
                    </small>
                  </div>

                  {/* Progress steps */}
                  <div
                    style={{
                      display: "grid",
<<<<<<< HEAD
                      gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                      gap: 10,
                      marginBottom: 14,
=======
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: 8,
                      marginBottom: 12,
>>>>>>> origin/Salih
                    }}
                  >
                    {steps.map((step, idx) => (
                      <div
                        key={idx}
                        style={{
<<<<<<< HEAD
                          padding: "12px 8px",
                          borderRadius: 12,
                          textAlign: "center",
                          background: step.active ? "rgba(14, 165, 233, 0.2)" : "rgba(8, 22, 36, 0.8)",
                          border: step.active ? "1px solid rgba(56, 189, 248, 0.5)" : "1px solid rgba(148, 163, 184, 0.2)",
                          opacity: step.active ? 1 : 0.65,
                          transition: "all 0.2s ease",
=======
                          padding: "10px 6px",
                          borderRadius: 10,
                          textAlign: "center",
                          background: step.active ? "rgba(34,211,238,0.1)" : "rgba(15,23,42,0.5)",
                          border: step.active ? "1px solid rgba(34,211,238,0.35)" : "1px solid rgba(148,163,184,0.1)",
                          opacity: step.active ? 1 : 0.45,
>>>>>>> origin/Salih
                        }}
                      >
                        <div
                          style={{
<<<<<<< HEAD
                            width: 26,
                            height: 26,
                            borderRadius: "50%",
                            background: step.active ? "#38bdf8" : "rgba(148, 163, 184, 0.2)",
                            color: step.active ? "#061826" : "#94a3b8",
                            fontSize: 12,
                            fontWeight: 800,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            margin: "0 auto 8px",
                            boxShadow: step.active ? "0 0 12px rgba(56, 189, 248, 0.45)" : "none",
=======
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            background: step.active ? "var(--accent)" : "rgba(148,163,184,0.2)",
                            color: step.active ? "#0a1628" : "var(--muted)",
                            fontSize: 11,
                            fontWeight: 700,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            margin: "0 auto 6px",
>>>>>>> origin/Salih
                          }}
                        >
                          {step.icon}
                        </div>
<<<<<<< HEAD
                        <div style={{ fontSize: 12, fontWeight: 700, color: "#f8fafc", lineHeight: 1.2 }}>{step.label}</div>
                        {step.sub && (
                          <div style={{ fontSize: 11, color: step.active ? "#7dd3fc" : "#94a3b8", fontWeight: step.active ? 600 : 400, marginTop: 4 }}>
                            {step.sub}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
=======
                        <div style={{ fontSize: 11, fontWeight: 650, lineHeight: 1.2 }}>{step.label}</div>
                        <div style={{ fontSize: 10, color: step.active ? "var(--accent)" : "var(--muted)", marginTop: 2 }}>
                          {step.sub}
                        </div>
                      </div>
                    ))}
                  </div>

                  {(sos.description || sos.title) && (
                    <p className="muted" style={{ fontSize: 13, margin: 0, lineHeight: 1.45 }}>
                      {sos.description || sos.title}
                    </p>
                  )}
>>>>>>> origin/Salih
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export default UserPage;