import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, {
  assignVolunteer,
  getAdminStats,
  getAllCoastalRiskAlerts,
  getNearbyVolunteers,
  getSOSAlerts,
  sendDirectMessage,
  updateSOSStatus,
  updateUserActive,
  updateUserRole,
} from "../services/api";

const VOLUNTEER_ROLES = ["volunteer", "guide", "lifeguard", "coastal_guard", "coast_guard"];

const isVolunteerRole = (role) => VOLUNTEER_ROLES.includes((role || "").toLowerCase());

function AdminPage({ onLogout }) {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);
  const [users, setUsers] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dispatchingId, setDispatchingId] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState("emergency");

  // Volunteer Controls & Filtering
  const [volFilter, setVolFilter] = useState("all");
  const [volSearch, setVolSearch] = useState("");
  const [busyUserId, setBusyUserId] = useState(null);

  // Users Directory & Details Modal
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userSearch, setUserSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);

  // Direct Message Modal
  const [messageTarget, setMessageTarget] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  // Nearby Volunteer Assignment Modal
  const [assignTargetSos, setAssignTargetSos] = useState(null);
  const [nearbyVols, setNearbyVols] = useState([]);
  const [loadingNearby, setLoadingNearby] = useState(false);

  const [districtThreats, setDistrictThreats] = useState([
    { district: "Ernakulam (Kochi)", risk: "Low", waves: "1.4 m", status: "Safe" },
    { district: "Kozhikode (Beach)", risk: "Medium", waves: "2.1 m", status: "Caution" },
    { district: "Thiruvananthapuram", risk: "High", waves: "2.9 m", status: "Red Alert" },
    { district: "Alappuzha", risk: "Low", waves: "1.2 m", status: "Safe" },
    { district: "Kollam", risk: "Low", waves: "1.1 m", status: "Safe" },
    { district: "Kannur", risk: "Medium", waves: "2.0 m", status: "Caution" },
  ]);

  const applyMlAlerts = (alertsList) => {
    if (!Array.isArray(alertsList) || alertsList.length === 0) return;
    setDistrictThreats(
      alertsList.map((a) => {
        const level = (a?.data?.risk_level || "LOW").toUpperCase();
        const colour = a?.data?.alert_colour || "Green";
        const waves = a?.data?.conditions?.["wave height"] || "1.2 m";
        const status =
          level === "SEVERE" || level === "HIGH"
            ? "Red Alert"
            : level === "MODERATE"
            ? "Caution"
            : "Safe";
        return {
          district: a.location || a?.data?.location || "Kerala Coast",
          risk:
            level === "SEVERE"
              ? "Severe"
              : level === "HIGH"
              ? "High"
              : level === "MODERATE"
              ? "Medium"
              : "Low",
          waves,
          status: `${status} (${colour})`,
        };
      })
    );
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem("user");
      if (!saved) {
        navigate("/");
        return;
      }
      const parsed = JSON.parse(saved);
      if ((parsed.role || "").toLowerCase() !== "admin") {
        navigate("/");
        return;
      }
      setAdmin(parsed);

      Promise.allSettled([
        api.get("/users"),
        getSOSAlerts(),
        getAllCoastalRiskAlerts(),
        getAdminStats(),
      ])
        .then(([usersRes, sosRes, mlRes, statsRes]) => {
          if (usersRes.status === "fulfilled" && Array.isArray(usersRes.value?.data)) {
            setUsers(usersRes.value.data);
          }
          if (sosRes.status === "fulfilled" && Array.isArray(sosRes.value?.data)) {
            setSosAlerts(sosRes.value.data);
          }
          if (mlRes.status === "fulfilled") {
            applyMlAlerts(mlRes.value?.data?.alerts);
          }
          if (statsRes.status === "fulfilled" && statsRes.value?.data) {
            setAdminStats(statsRes.value.data);
          }
        })
        .finally(() => setLoading(false));

      const pollTimer = setInterval(() => {
        getSOSAlerts()
          .then((res) => {
            if (Array.isArray(res?.data)) setSosAlerts(res.data);
          })
          .catch(() => {});

        api
          .get("/users")
          .then((res) => {
            if (Array.isArray(res?.data)) setUsers(res.data);
          })
          .catch(() => {});
      }, 4000);

      return () => clearInterval(pollTimer);
    } catch {
      navigate("/");
    }
  }, [navigate]);

  const handleAcceptSOS = async (incidentId) => {
    setDispatchingId(incidentId);
    try {
      await updateSOSStatus(incidentId, "in_progress", "Dispatched to coast volunteers");
      setSosAlerts((prev) =>
        prev.map((a) => (a.incident_id === incidentId ? { ...a, status: "in_progress" } : a))
      );
      alert("🚨 SOS Accepted! Notification dispatched to all registered Coast Volunteers.");
    } catch (err) {
      alert("Could not update SOS status: " + (err.response?.data?.detail || err.message));
    } finally {
      setDispatchingId(null);
    }
  };

  const handleToggleUserActive = async (userObj, nextActive) => {
    const uid = userObj.user_id || userObj.id;
    setBusyUserId(uid);
    try {
      await updateUserActive(uid, nextActive);
      setUsers((prev) =>
        prev.map((u) => ((u.user_id || u.id) === uid ? { ...u, is_active: nextActive } : u))
      );
      if (selectedUser && (selectedUser.user_id || selectedUser.id) === uid) {
        setSelectedUser((prev) => ({ ...prev, is_active: nextActive }));
      }
    } catch (err) {
      alert("Failed to update user status: " + (err.response?.data?.detail || err.message));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleChangeRole = async (userObj, newRole) => {
    const uid = userObj.user_id || userObj.id;
    setBusyUserId(uid);
    try {
      await updateUserRole(uid, newRole);
      setUsers((prev) =>
        prev.map((u) => ((u.user_id || u.id) === uid ? { ...u, role: newRole } : u))
      );
      if (selectedUser && (selectedUser.user_id || selectedUser.id) === uid) {
        setSelectedUser((prev) => ({ ...prev, role: newRole }));
      }
    } catch (err) {
      alert("Failed to change role: " + (err.response?.data?.detail || err.message));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleOpenNearbyAssign = async (sos) => {
    setAssignTargetSos(sos);
    setLoadingNearby(true);
    setNearbyVols([]);
    try {
      const res = await getNearbyVolunteers(sos.incident_id);
      if (Array.isArray(res?.data)) setNearbyVols(res.data);
    } catch {
      setNearbyVols([]);
    } finally {
      setLoadingNearby(false);
    }
  };

  const handleAssignSpecificVolunteer = async (volunteerId) => {
    if (!assignTargetSos) return;
    try {
      await assignVolunteer(assignTargetSos.incident_id, volunteerId);
      setSosAlerts((prev) =>
        prev.map((a) =>
          a.incident_id === assignTargetSos.incident_id ? { ...a, status: "in_progress" } : a
        )
      );
      setAssignTargetSos(null);
      alert("✅ Volunteer assigned to SOS incident.");
    } catch (err) {
      alert("Assignment failed: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleSendDirectMessage = async (e) => {
    e.preventDefault();
    if (!messageTarget || !messageText.trim()) return;
    setSendingMsg(true);
    try {
      await sendDirectMessage({
        recipient_id: messageTarget.user_id || messageTarget.id,
        body: messageText.trim(),
      });
      setMessageTarget(null);
      setMessageText("");
      alert("📨 Message sent.");
    } catch (err) {
      alert("Could not send message: " + (err.response?.data?.detail || err.message));
    } finally {
      setSendingMsg(false);
    }
  };

  const handleLogout = () => {
    if (onLogout) onLogout();
    else {
      localStorage.removeItem("user");
      navigate("/");
    }
  };

  const volunteers = useMemo(() => users.filter((u) => isVolunteerRole(u.role)), [users]);
  const regularUsers = useMemo(() => users.filter((u) => !isVolunteerRole(u.role)), [users]);

  const filteredVolunteers = useMemo(() => {
    const q = volSearch.trim().toLowerCase();
    return volunteers.filter((v) => {
      if (volFilter === "on_duty" && !v.on_duty) return false;
      if (volFilter === "off_duty" && v.on_duty) return false;
      if (volFilter === "inactive" && v.is_active !== false) return false;
      if (!q) return true;
      return (
        (v.name || "").toLowerCase().includes(q) ||
        (v.email || "").toLowerCase().includes(q) ||
        (v.location || "").toLowerCase().includes(q) ||
        (v.phone || "").toLowerCase().includes(q)
      );
    });
  }, [volunteers, volFilter, volSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const role = (u.role || "").toLowerCase();
      if (userRoleFilter === "citizen" && role !== "user" && role !== "citizen") return false;
      if (userRoleFilter === "fisherman" && (u.user_type || "").toLowerCase() !== "fisherman") return false;
      if (userRoleFilter === "volunteer" && !isVolunteerRole(role)) return false;
      if (userRoleFilter === "admin" && role !== "admin") return false;
      if (!q) return true;
      return (
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.location || "").toLowerCase().includes(q) ||
        (u.phone || "").toLowerCase().includes(q)
      );
    });
  }, [users, userRoleFilter, userSearch]);

  if (loading || !admin) {
    return (
      <div className="container" style={{ padding: "80px 24px", textAlign: "center" }}>
        <p className="message">Authenticating Admin Command Center...</p>
      </div>
    );
  }

  const highAlertZoneCount = districtThreats.filter(
    (d) => d.risk === "High" || d.risk === "Severe"
  ).length;

  return (
    <div className="container admin-page-container" style={{ position: "relative" }}>
      {/* ☰ SLIDE-OUT LEFT DRAWER */}
      {menuOpen && (
        <div onClick={() => setMenuOpen(false)} className="drawer-backdrop">
          <div onClick={(e) => e.stopPropagation()} className="drawer-panel">
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", paddingBottom: "14px", borderBottom: "1px solid var(--line)" }}>
                <b style={{ fontSize: "16px", color: "var(--accent)" }}>⚡ Admin Command Desk</b>
                <button
                  onClick={() => setMenuOpen(false)}
                  style={{ background: "none", border: "none", color: "var(--muted)", fontSize: "20px", cursor: "pointer" }}
                >
                  ×
                </button>
              </div>

              <div className="glass" style={{ padding: "16px", marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
                  <div style={{ width: "44px", height: "44px", borderRadius: "50%", background: "var(--accent-light)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px" }}>
                    ⚡
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "16px" }}>{admin.name}</h3>
                    <span style={{ fontSize: "11px", padding: "2px 8px", borderRadius: "999px", background: "var(--accent-light)", color: "var(--accent-dark)", fontWeight: 700 }}>
                      STATE SUPER ADMIN
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: "13px", color: "var(--muted)", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div>📍 HQ: <b style={{ color: "var(--text)" }}>{admin.location}</b></div>
                  <div>📧 {admin.email}</div>
                  <div>🛡️ Access Level: <b style={{ color: "var(--safe)" }}>Full Clearance</b></div>
                </div>
              </div>

              <div className="glass" style={{ padding: "16px" }}>
                <h4 style={{ fontSize: "14px", color: "var(--accent)", margin: "0 0 10px" }}>📊 Quick Telemetry</h4>
                <div style={{ fontSize: "13px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span className="muted">Total Users:</span>
                    <b>{users.length}</b>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span className="muted">Volunteers On Duty:</span>
                    <b style={{ color: "var(--safe)" }}>{volunteers.filter((v) => v.on_duty).length}</b>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span className="muted">Active SOS Tickets:</span>
                    <b style={{ color: sosAlerts.length > 0 ? "var(--high)" : "var(--safe)" }}>{sosAlerts.length}</b>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ paddingTop: "16px", borderTop: "1px solid var(--line)", marginTop: "16px" }}>
              <button className="btn btn-ghost full" onClick={handleLogout} style={{ width: "100%", justifyContent: "center" }}>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. COMPACT TOP HEADER */}
      <header className="portal-header-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open Admin Profile & Options Menu"
            className="btn btn-ghost"
            style={{ padding: "9px 15px", borderRadius: 12, gap: 8, fontSize: 14, fontWeight: 600 }}
          >
            <span style={{ fontSize: 16 }}>☰</span>
            Menu
          </button>
          <div className="title-group">
            <h1 style={{ fontSize: 22, margin: 0 }}>
              State Maritime Desk: <span className="highlight">{admin.name}</span>
            </h1>
            <p className="muted" style={{ fontSize: 13, margin: "2px 0 0" }}>
              📍 {admin.location} · Super Admin Command Center
            </p>
          </div>
        </div>

        <span className={sosAlerts.length > 0 ? "badge-off-duty" : "badge-on-duty"} style={{ padding: "6px 16px", fontSize: "12px" }}>
          <span>{sosAlerts.length > 0 ? "🚨" : "🟢"}</span>
          <span>{sosAlerts.length} Active SOS Distress Tickets</span>
        </span>
      </header>

      {/* 2. KPI SUMMARY ROW */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px", marginBottom: "24px" }}>
        <div className="kpi-metric-card">
          <p className="muted">Registered Users</p>
          <h2 style={{ color: "var(--accent)" }}>{users.length}</h2>
          <small className="muted">{regularUsers.length} citizens &amp; fishermen</small>
        </div>
        <div className="kpi-metric-card">
          <p className="muted">Coast Volunteers</p>
          <h2 style={{ color: "var(--safe)" }}>{volunteers.filter((v) => v.on_duty).length} / {volunteers.length}</h2>
          <small className="muted">On duty · {volunteers.filter((v) => v.is_active === false).length} pending/suspended</small>
        </div>
        <div className="kpi-metric-card">
          <p className="muted">Open SOS Calls</p>
          <h2 style={{ color: sosAlerts.length > 0 ? "var(--high)" : "var(--safe)" }}>
            {adminStats?.open_sos_count ?? sosAlerts.filter((s) => s.status !== "resolved").length}
          </h2>
          <small className="muted">Total logged: {adminStats?.total_sos_count ?? sosAlerts.length}</small>
        </div>
        <div className="kpi-metric-card">
          <p className="muted">High Alert Zones</p>
          <h2 style={{ color: highAlertZoneCount > 0 ? "var(--high)" : "var(--safe)" }}>{highAlertZoneCount}</h2>
          <small className="muted">Live ML station scan</small>
        </div>
      </div>

      {/* 3. TABBED NAVIGATION */}
      <div
        className="glass"
        style={{
          display: "flex",
          gap: "10px",
          flexWrap: "wrap",
          padding: "12px 16px",
          marginBottom: "24px",
        }}
      >
        {[
          { id: "emergency", label: `🚨 Emergency Desk (${sosAlerts.length})` },
          { id: "volunteers", label: `🦺 Volunteers (${volunteers.length})` },
          { id: "users", label: `👥 Users (${users.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={activeTab === tab.id ? "btn btn-primary" : "btn btn-ghost"}
            style={{ padding: "9px 18px", fontSize: "13.5px" }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: EMERGENCY DESK ==================== */}
      {activeTab === "emergency" && (
        <>
          <div className="glass" style={{ padding: "28px", marginBottom: "28px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "24px" }}>🚨</span>
                <div>
                  <h3 style={{ margin: 0 }}>Incoming Emergency SOS Distress Calls</h3>
                  <p className="muted" style={{ fontSize: "13px", marginTop: "2px" }}>
                    Live distress beacon calls from citizens and seafarers along Kerala coast.
                  </p>
                </div>
              </div>
              <span
                style={{
                  padding: "4px 14px",
                  borderRadius: "999px",
                  fontSize: "12px",
                  fontWeight: 700,
                  background: sosAlerts.length > 0 ? "var(--high-bg)" : "var(--safe-bg)",
                  color: sosAlerts.length > 0 ? "var(--high)" : "var(--safe)",
                }}
              >
                {sosAlerts.length} Active Distress Ticket(s)
              </span>
            </div>

            {sosAlerts.length === 0 ? (
              <div style={{ textAlign: "center", padding: "30px", background: "var(--card-soft)", borderRadius: "14px", border: "1px dashed var(--line)" }}>
                <p className="muted">🟢 All coast sectors quiet. No pending SOS emergency distress calls.</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {sosAlerts.map((sos) => {
                  const isDispatched = sos.status === "in_progress";
                  const isVolunteerConfirmed = sos.status === "verified";
                  const isResolved = sos.status === "resolved";

                  return (
                    <div
                      key={sos.incident_id}
                      style={{
                        background: "linear-gradient(135deg, #071b2e 0%, #0f2942 100%)",
                        border: "1px solid rgba(56, 189, 248, 0.25)",
                        borderRadius: "var(--radius-sm)",
                        padding: "18px 20px",
                        borderLeft: isResolved
                          ? "4px solid #34d399"
                          : isVolunteerConfirmed
                          ? "4px solid #38bdf8"
                          : isDispatched
                          ? "4px solid #f97316"
                          : "4px solid #ef4444",
                        boxShadow: "0 10px 26px rgba(2, 12, 24, 0.35)",
                        color: "#f8fafc",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "16px",
                      }}
                    >
                      <div style={{ flex: "1 1 300px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px", flexWrap: "wrap" }}>
                          <b style={{ color: "#ffffff", fontSize: "15px" }}>📍 {sos.place} ({sos.district})</b>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "3px 10px",
                              borderRadius: "999px",
                              background: isResolved
                                ? "rgba(16, 185, 129, 0.2)"
                                : isVolunteerConfirmed
                                ? "rgba(56, 189, 248, 0.2)"
                                : isDispatched
                                ? "rgba(249, 115, 22, 0.22)"
                                : "rgba(239, 68, 68, 0.22)",
                              color: isResolved
                                ? "#34d399"
                                : isVolunteerConfirmed
                                ? "#7dd3fc"
                                : isDispatched
                                ? "#fdba74"
                                : "#fca5a5",
                              border: isResolved
                                ? "1px solid rgba(52, 211, 153, 0.45)"
                                : isVolunteerConfirmed
                                ? "1px solid rgba(56, 189, 248, 0.45)"
                                : isDispatched
                                ? "1px solid rgba(249, 115, 22, 0.45)"
                                : "1px solid rgba(239, 68, 68, 0.45)",
                            }}
                          >
                            {isResolved
                              ? "✅ RESCUE ALL CLEARED"
                              : isVolunteerConfirmed
                              ? "🤝 VOLUNTEER RESPONDING ON SITE"
                              : isDispatched
                              ? "⏳ WAITING FOR VOLUNTEER CONFIRMATION"
                              : "🚨 PENDING ADMIN DISPATCH"}
                          </span>
                        </div>
                        <p style={{ fontSize: "14px", color: "#e2e8f0", margin: "6px 0", background: "rgba(6, 20, 34, 0.75)", border: "1px solid rgba(148, 163, 184, 0.2)", padding: "8px 12px", borderRadius: "8px" }}>
                          {sos.description || sos.title}
                        </p>
                        <div style={{ display: "flex", gap: "16px", fontSize: "12.5px", color: "#94a3b8", marginTop: "8px", flexWrap: "wrap" }}>
                          <span>📞 Caller: <b style={{ color: "#f8fafc" }}>{sos.reporter_phone || "Not provided"}</b></span>
                          {sos.latitude && sos.longitude && (
                            <span>🌐 GPS: <b style={{ color: "#7dd3fc" }}>{Number(sos.latitude).toFixed(4)}, {Number(sos.longitude).toFixed(4)}</b></span>
                          )}
                          <span>🕒 Reported: <b style={{ color: "#cbd5e1" }}>{new Date(sos.reported_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</b></span>
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                        {!isDispatched && !isVolunteerConfirmed && !isResolved && (
                          <button
                            className="btn btn-sos"
                            style={{ padding: "8px 16px", fontSize: "13px" }}
                            onClick={() => handleAcceptSOS(sos.incident_id)}
                            disabled={dispatchingId === sos.incident_id}
                          >
                            {dispatchingId === sos.incident_id ? "Dispatching..." : "Accept & Dispatch Volunteers 📢"}
                          </button>
                        )}
                        {!isResolved && (
                          <button
                            className="btn btn-ghost"
                            style={{ padding: "8px 14px", fontSize: "13px" }}
                            onClick={() => handleOpenNearbyAssign(sos)}
                          >
                            🦺 Assign Nearby Volunteer
                          </button>
                        )}
                        {isDispatched && !isVolunteerConfirmed && !isResolved && (
                          <span style={{ fontSize: "12.5px", padding: "7px 12px", borderRadius: "8px", background: "var(--medium-bg)", color: "var(--medium)", fontWeight: 600 }}>
                            ⏳ Awaiting volunteer
                          </span>
                        )}
                        {isVolunteerConfirmed && !isResolved && (
                          <span style={{ fontSize: "12.5px", padding: "7px 12px", borderRadius: "8px", background: "var(--accent-light)", color: "var(--accent-dark)", fontWeight: 600 }}>
                            🤝 Assisting on site
                          </span>
                        )}
                        {isResolved && (
                          <span style={{ fontSize: "12.5px", padding: "7px 12px", borderRadius: "8px", background: "var(--safe-bg)", color: "var(--safe)", fontWeight: 600 }}>
                            ✅ Rescue cleared
                          </span>
                        )}
                        {sos.reporter_phone && (
                          <a href={`tel:${sos.reporter_phone}`} className="btn btn-ghost" style={{ padding: "8px 14px", fontSize: "13px", textDecoration: "none" }}>
                            📞 Call Caller
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* ==================== TAB 2: VOLUNTEER CONTROL & APPROVAL ==================== */}
      {activeTab === "volunteers" && (
        <div className="glass-table-wrapper">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h3 style={{ margin: 0, color: "var(--accent-dark)" }}>🦺 Coast Volunteers — Control &amp; Approval</h3>
              <p className="muted" style={{ fontSize: "13px", marginTop: "2px" }}>
                Approve volunteer accounts, monitor live duty status, and send direct dispatches.
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <input
                type="search"
                placeholder="Search volunteer, district, phone..."
                value={volSearch}
                onChange={(e) => setVolSearch(e.target.value)}
                style={{ padding: "8px 12px", borderRadius: "10px", border: "1px solid var(--line-strong)", background: "#fff", color: "var(--text)", fontSize: "13px", minWidth: "220px" }}
              />
              {[
                { id: "all", label: "All" },
                { id: "on_duty", label: "🟢 On Duty" },
                { id: "off_duty", label: "🔴 Off Duty" },
                { id: "inactive", label: "⏳ Pending / Inactive" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setVolFilter(f.id)}
                  className={volFilter === f.id ? "btn btn-primary" : "btn btn-ghost"}
                  style={{ padding: "7px 13px", fontSize: "12.5px" }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredVolunteers.length === 0 ? (
            <p className="muted" style={{ textAlign: "center", padding: "30px" }}>No volunteers match the selected filter.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Volunteer</th>
                    <th>District</th>
                    <th>Duty</th>
                    <th>Account Status</th>
                    <th>Contact</th>
                    <th>Controls</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVolunteers.map((v, i) => {
                    const uid = v.user_id || v.id;
                    const isOnDuty = Boolean(v.on_duty);
                    const isActive = v.is_active !== false;
                    return (
                      <tr key={uid || i}>
                        <td>
                          <b style={{ display: "block" }}>{v.name}</b>
                          <small className="muted">{v.email}</small>
                        </td>
                        <td>📍 {v.location}</td>
                        <td>
                          <span className={isOnDuty ? "badge-on-duty" : "badge-off-duty"}>
                            {isOnDuty ? "🟢 ON DUTY" : "🔴 OFF DUTY"}
                          </span>
                        </td>
                        <td>
                          <span className={isActive ? "badge-on-duty" : "badge-off-duty"}>
                            {isActive ? "Approved / Active" : "Pending / Suspended"}
                          </span>
                        </td>
                        <td>{v.phone || "—"}</td>
                        <td>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button
                              className={isActive ? "btn btn-ghost" : "btn btn-primary"}
                              style={{ padding: "6px 12px", fontSize: "12px" }}
                              disabled={busyUserId === uid}
                              onClick={() => handleToggleUserActive(v, !isActive)}
                            >
                              {isActive ? "Suspend" : "Approve ✓"}
                            </button>
                            <button
                              className="btn btn-ghost"
                              style={{ padding: "6px 12px", fontSize: "12px" }}
                              onClick={() => setMessageTarget(v)}
                            >
                              💬 Message
                            </button>
                            <button
                              className="btn btn-ghost"
                              style={{ padding: "6px 12px", fontSize: "12px" }}
                              onClick={() => setSelectedUser(v)}
                            >
                              Details
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: USER DIRECTORY & DETAILS ==================== */}
      {activeTab === "users" && (
        <div className="glass-table-wrapper">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h3 style={{ margin: 0 }}>👥 User Directory &amp; Account Details</h3>
              <p className="muted" style={{ fontSize: "13px", marginTop: "2px" }}>
                Search citizens, fishermen, volunteers and view full account history.
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <input
                type="search"
                placeholder="Search name, email, district..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={{ padding: "8px 12px", borderRadius: "10px", border: "1px solid var(--line-strong)", background: "#fff", color: "var(--text)", fontSize: "13px", minWidth: "220px" }}
              />
              {["all", "citizen", "fisherman", "volunteer", "admin"].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setUserRoleFilter(r)}
                  className={userRoleFilter === r ? "btn btn-primary" : "btn btn-ghost"}
                  style={{ padding: "7px 13px", fontSize: "12.5px", textTransform: "capitalize" }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <p className="muted" style={{ textAlign: "center", padding: "30px" }}>No matching users found.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>District</th>
                    <th>Contact</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u, i) => {
                    const uid = u.user_id || u.id;
                    const isActive = u.is_active !== false;
                    return (
                      <tr key={uid || i}>
                        <td>
                          <b style={{ display: "block" }}>{u.name}</b>
                          <small className="muted">{u.email}</small>
                        </td>
                        <td style={{ textTransform: "capitalize" }}>{u.user_type || u.role || "Citizen"}</td>
                        <td>📍 {u.location}</td>
                        <td>{u.phone || "—"}</td>
                        <td>
                          <span className={isActive ? "badge-on-duty" : "badge-off-duty"}>
                            {isActive ? "Active" : "Suspended"}
                          </span>
                        </td>
                        <td>
                          <button className="btn btn-primary" style={{ padding: "6px 14px", fontSize: "12px" }} onClick={() => setSelectedUser(u)}>
                            View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: USER / VOLUNTEER DETAILS ==================== */}
      {selectedUser && (
        <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "520px", width: "92%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0 }}>👤 User Details: {selectedUser.name}</h3>
              <button className="btn btn-ghost" style={{ padding: "4px 10px" }} onClick={() => setSelectedUser(null)}>×</button>
            </div>
            <div style={{ display: "grid", gap: "8px", fontSize: "13.5px", marginBottom: "16px" }}>
              <div><b>User ID:</b> #{selectedUser.user_id || selectedUser.id}</div>
              <div><b>Email:</b> {selectedUser.email}</div>
              <div><b>Phone:</b> {selectedUser.phone || "Not provided"}</div>
              <div><b>District:</b> 📍 {selectedUser.location}</div>
              <div><b>Type / Role:</b> {selectedUser.user_type || "Standard"} ({selectedUser.role})</div>
              <div><b>Registered:</b> {selectedUser.registered_at ? String(selectedUser.registered_at).slice(0, 10) : "—"}</div>
            </div>

            <div style={{ display: "flex", gap: "10px", alignItems: "center", marginBottom: "16px", flexWrap: "wrap" }}>
              <label style={{ fontSize: "13px", fontWeight: 600 }}>Change Role:</label>
              <select
                value={(selectedUser.role || "user").toLowerCase()}
                onChange={(e) => handleChangeRole(selectedUser, e.target.value)}
                disabled={busyUserId === (selectedUser.user_id || selectedUser.id)}
                style={{ padding: "7px 10px", borderRadius: "8px" }}
              >
                <option value="user">Citizen / User</option>
                <option value="volunteer">Volunteer</option>
                <option value="admin">Admin</option>
              </select>
              <button
                className={selectedUser.is_active !== false ? "btn btn-ghost" : "btn btn-primary"}
                onClick={() => handleToggleUserActive(selectedUser, selectedUser.is_active === false)}
                disabled={busyUserId === (selectedUser.user_id || selectedUser.id)}
              >
                {selectedUser.is_active !== false ? "Suspend Account" : "Activate / Approve ✓"}
              </button>
            </div>

            <div>
              <h4 style={{ margin: "0 0 8px", fontSize: "13.5px" }}>Recent SOS / Incident History</h4>
              <div style={{ maxHeight: "150px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px" }}>
                {sosAlerts
                  .filter(
                    (s) =>
                      (s.reporter_phone && s.reporter_phone === selectedUser.phone) ||
                      (s.description || "").toLowerCase().includes((selectedUser.email || "").toLowerCase())
                  )
                  .map((s) => (
                    <div key={s.incident_id} style={{ padding: "8px 10px", borderRadius: "8px", background: "var(--card-soft)", fontSize: "12.5px" }}>
                      <b>#{s.incident_id} · {s.place}</b> — {s.status}
                    </div>
                  ))}
                {sosAlerts.filter(
                  (s) =>
                    (s.reporter_phone && s.reporter_phone === selectedUser.phone) ||
                    (s.description || "").toLowerCase().includes((selectedUser.email || "").toLowerCase())
                ).length === 0 && <p className="muted small">No SOS incidents linked to this account.</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: DIRECT MESSAGE VOLUNTEER ==================== */}
      {messageTarget && (
        <div className="modal-overlay" onClick={() => setMessageTarget(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "440px", width: "92%" }}>
            <h3 style={{ margin: "0 0 10px" }}>💬 Message {messageTarget.name}</h3>
            <form onSubmit={handleSendDirectMessage} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <textarea
                rows={3}
                placeholder="Write operational instructions..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                required
              />
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button type="button" className="btn btn-ghost" onClick={() => setMessageTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={sendingMsg}>
                  {sendingMsg ? "Sending..." : "Send Message"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ASSIGN NEARBY VOLUNTEER ==================== */}
      {assignTargetSos && (
        <div className="modal-overlay" onClick={() => setAssignTargetSos(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "480px", width: "92%" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <h3 style={{ margin: 0 }}>🦺 Nearby Volunteers — {assignTargetSos.place}</h3>
              <button className="btn btn-ghost" style={{ padding: "4px 10px" }} onClick={() => setAssignTargetSos(null)}>×</button>
            </div>
            {loadingNearby ? (
              <p className="muted">Searching nearby volunteers...</p>
            ) : nearbyVols.length === 0 ? (
              <p className="muted">No nearby volunteers returned. You can still use "Accept &amp; Dispatch Volunteers" to broadcast to all.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "280px", overflowY: "auto" }}>
                {nearbyVols.map((nv) => (
                  <div key={nv.volunteer_id || nv.user_id} style={{ padding: "10px 12px", borderRadius: "10px", background: "var(--card-soft)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <b>{nv.full_name || nv.name}</b>
                      <div className="muted" style={{ fontSize: "12px" }}>
                        {nv.district || nv.place} {nv.distance_km != null ? `· ${Number(nv.distance_km).toFixed(1)} km` : ""}
                      </div>
                    </div>
                    <button className="btn btn-primary" style={{ padding: "6px 12px", fontSize: "12px" }} onClick={() => handleAssignSpecificVolunteer(nv.volunteer_id)}>
                      Assign
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPage;
