import { useState, useEffect } from "react";
import { getWeatherRiskPrediction } from "../services/api";
import { getLiveWeatherByCoords } from "../services/weather_api";

function RiskTickerBar() {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchRisk = async (lat = 9.9312, lon = 76.2673, place = "Kerala Coast") => {
      try {
        const res = await getWeatherRiskPrediction(lat, lon, place);
        if (mounted && res?.data) {
          setPrediction(res.data);
        }
      } catch (err) {
        console.warn("Ticker risk prediction fetch error:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const live = await getLiveWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
            await fetchRisk(pos.coords.latitude, pos.coords.longitude, live.location || live.district);
          } catch {
            await fetchRisk(pos.coords.latitude, pos.coords.longitude);
          }
        },
        () => {
          fetchRisk(9.9312, 76.2673, "Kochi");
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
      );
    } else {
      fetchRisk(9.9312, 76.2673, "Kochi");
    }

    return () => {
      mounted = false;
    };
  }, []);

  if (loading && !prediction) return null;

  const data = prediction?.data || {};
  const riskLevel = data.risk_level || "LOW";
  const alertColour = data.alert_colour || "Green";
  const englishText = prediction?.english || "Normal coastal conditions. No severe weather alert.";
  const malayalamText = prediction?.malayalam || "";
  const location = prediction?.location || data.location || "Kerala Coast";
  const probPercent = prediction?.probability != null ? (prediction.probability * 100).toFixed(1) : "0.1";

  // Color theme based on risk severity
  const isHigh = riskLevel === "HIGH" || riskLevel === "SEVERE";
  const isModerate = riskLevel === "MODERATE";

  const bgStyle = isHigh
    ? "linear-gradient(90deg, #7f1d1d 0%, #dc2626 50%, #7f1d1d 100%)"
    : isModerate
    ? "linear-gradient(90deg, #713f12 0%, #d97706 50%, #713f12 100%)"
    : "linear-gradient(90deg, #064e3b 0%, #059669 50%, #064e3b 100%)";

  const badgeBg = isHigh ? "#ef4444" : isModerate ? "#f59e0b" : "#10b981";

  return (
    <div
      className="risk-ticker-wrapper"
      style={{
        background: bgStyle,
        color: "#ffffff",
        borderBottom: "1px solid rgba(255, 255, 255, 0.2)",
        boxShadow: "0 2px 10px rgba(0, 0, 0, 0.35)",
        display: "flex",
        alignItems: "center",
        height: "38px",
        overflow: "hidden",
        position: "relative",
        zIndex: 25,
      }}
    >
      {/* Sticky Left Badge */}
      <div
        className="risk-ticker-badge"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "0 14px",
          height: "100%",
          background: "rgba(0, 0, 0, 0.45)",
          backdropFilter: "blur(6px)",
          borderRight: "1px solid rgba(255, 255, 255, 0.2)",
          whiteSpace: "nowrap",
          zIndex: 2,
          fontWeight: 700,
          fontSize: "12px",
          letterSpacing: "0.03em",
          textTransform: "uppercase",
        }}
      >
        <span style={{ fontSize: "14px" }}>⚡</span>
        <span>AI RISK:</span>
        <span
          style={{
            background: badgeBg,
            color: "#ffffff",
            padding: "2px 8px",
            borderRadius: "10px",
            fontSize: "11px",
            fontWeight: 800,
          }}
        >
          {riskLevel} ({alertColour})
        </span>
      </div>

      {/* Marquee Scrolling Content */}
      <div
        className="risk-marquee-container"
        style={{
          flex: 1,
          overflow: "hidden",
          whiteSpace: "nowrap",
          display: "flex",
          alignItems: "center",
          position: "relative",
          height: "100%",
        }}
      >
        <marquee
          behavior="scroll"
          direction="left"
          scrollamount="6"
          onMouseOver={(e) => e.target.stop()}
          onMouseOut={(e) => e.target.start()}
          style={{
            display: "flex",
            alignItems: "center",
            width: "100%",
            fontSize: "13px",
            color: "#ffffff",
            cursor: "pointer",
          }}
          title="Hover mouse to pause scrolling"
        >
          <span style={{ fontWeight: 800, marginRight: "16px", color: "#fef08a", letterSpacing: "0.04em" }}>
            📍 [{location.toUpperCase()}]
          </span>
          <span style={{ fontWeight: 650, marginRight: "28px" }}>
            📢 {englishText}
          </span>
          {malayalamText && (
            <span style={{ marginRight: "32px", color: "#67e8f9", fontStyle: "italic", fontWeight: 600 }}>
              🔔 {malayalamText}
            </span>
          )}
          <span style={{ opacity: 0.9, fontSize: "11.5px", marginRight: "36px", color: "#e2e8f0" }}>
            (ML Confidence Risk Probability: {probPercent}%)
          </span>
        </marquee>
      </div>
    </div>
  );
}

export default RiskTickerBar;
