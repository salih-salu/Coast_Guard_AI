import { useEffect, useState } from "react";
import { getLiveWeatherByCoords } from "../services/weather_api";
<<<<<<< HEAD
import { getWeatherRiskPrediction } from "../services/api";

function WeatherCard({ title = "🌤️ Live Coast Weather" }) {
    const [weather, setWeather] = useState(null);
    const [gpsEnabled, setGpsEnabled] = useState(true);
    const [riskPrediction, setRiskPrediction] = useState(null);
    const [loadingRisk, setLoadingRisk] = useState(false);
=======

function WeatherCard({ title = "🌤️ Live Coastal Weather" }) {
    const [weather, setWeather] = useState(null);
    const [gpsEnabled, setGpsEnabled] = useState(true);
>>>>>>> origin/Salih

    const loadWeather = async (lat, lon) => {
        try {
            const live = await getLiveWeatherByCoords(lat, lon);
            setWeather(live);
<<<<<<< HEAD

            // Fetch live ML AI Risk Prediction
            setLoadingRisk(true);
            getWeatherRiskPrediction(lat, lon, live.location || live.district || "Kerala Coast")
                .then((res) => {
                    if (res?.data) {
                        setRiskPrediction(res.data);
                    }
                })
                .catch((e) => console.warn("Risk prediction fetch err:", e))
                .finally(() => setLoadingRisk(false));
=======
>>>>>>> origin/Salih
        } catch (err) {
            console.warn("Weather load error:", err);
        }
    };

    const requestGps = () => {
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    setGpsEnabled(true);
                    await loadWeather(pos.coords.latitude, pos.coords.longitude);
                },
                () => {
                    setGpsEnabled(false);
                    setWeather(null);
                },
<<<<<<< HEAD
                { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
=======
                { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
>>>>>>> origin/Salih
            );
        } else {
            setGpsEnabled(false);
            setWeather(null);
        }
    };

    useEffect(() => {
        requestGps();
    }, []);

    const safe = weather && Number(weather.wave_height || 0) < 2.5 && Number(weather.wind_speed || 0) < 35;

<<<<<<< HEAD
    // AI Risk status colors and badges
    const riskLevel = riskPrediction?.data?.risk_level || (safe ? "LOW" : "MODERATE");
    const alertColour = riskPrediction?.data?.alert_colour || (safe ? "Green" : "Yellow");
    const riskBadgeClass =
        riskLevel === "LOW" ? "safe" : riskLevel === "MODERATE" ? "warn" : "danger";

    return (
        <section className="dashboard-weather" id="weather" style={{ marginBottom: "24px" }}>
            <div className="section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                <h2 className="section-title">{title}</h2>
                {riskPrediction && (
                    <span
                        className={`status ${riskBadgeClass}`}
                        style={{
                            fontSize: "12px",
                            padding: "4px 12px",
                            borderRadius: "20px",
                            fontWeight: 700,
                            letterSpacing: "0.02em",
                        }}
                    >
                        🤖 AI Risk: {riskLevel} ({alertColour} Alert)
                    </span>
                )}
=======
    return (
        <section className="dashboard-weather" id="weather" style={{ marginBottom: "24px" }}>
            <div className="section-header">
                <h2 className="section-title">{title}</h2>
>>>>>>> origin/Salih
            </div>

            {!gpsEnabled ? (
                <div
                    className="weather-card"
                    style={{
                        textAlign: "center",
                        padding: "32px 20px",
                        background: "var(--card)",
                        border: "1px dashed var(--line)",
                        borderRadius: "16px",
                    }}
                >
                    <div style={{ fontSize: "36px", marginBottom: "8px" }}>📡</div>
                    <h3 style={{ fontSize: "17px", marginBottom: "6px" }}>Location is Turned Off</h3>
                    <p className="muted" style={{ fontSize: "13.5px", maxWidth: "340px", margin: "0 auto 16px" }}>
<<<<<<< HEAD
                        Turn on device GPS to view real-time sea wave height, wind, and AI coast risk alerts.
=======
                        Turn on device GPS to view real-time sea wave height, wind, and coastal surge alerts.
>>>>>>> origin/Salih
                    </p>
                    <button className="btn btn-primary" onClick={requestGps}>
                        Turn On Location 📍
                    </button>
                </div>
            ) : weather ? (
<<<<<<< HEAD
                <div className="weather-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "16px", alignItems: "center" }}>
                        <div className="weather-main">
                            <p className="location">📍 {weather.location}</p>
                            <div className="temp">{weather.temp}°C</div>
                            <p className="condition">{weather.condition}</p>

                            <span className={`status ${safe ? "safe" : "danger"}`}>
                                {safe ? "✅ Safe to go to sea" : "⚠️ High Surge - Caution advised"}
                            </span>
                        </div>

                        <div className="weather-grid" style={{ flex: 1, minWidth: "260px" }}>
                            <div className="mini">
                                <span className="mini-icon">🌊</span>
                                <b>{weather.wave_height} m</b>
                                <small>Wave height</small>
                            </div>
                            <div className="mini">
                                <span className="mini-icon">💨</span>
                                <b>{weather.wind_speed} km/h</b>
                                <small>Wind speed</small>
                            </div>
                            <div className="mini">
                                <span className="mini-icon">💧</span>
                                <b>{weather.humidity}%</b>
                                <small>Humidity</small>
                            </div>
                            <div className="mini">
                                <span className="mini-icon">👁️</span>
                                <b>{weather.visibility} km</b>
                                <small>Visibility</small>
                            </div>
                        </div>
                    </div>

                    {/* ⚡ HIGHLIGHTED AI COAST RISK PREDICTION (MATCHING HOME LIGHT-BLUE THEME) */}
                    {riskPrediction && (
                        <div
                            className={`prediction-poster poster-${riskLevel.toLowerCase()}`}
                            style={{
                                background: "var(--card)",
                                border: "1px solid var(--line)",
                                borderTop: `4px solid ${
                                    riskLevel === "LOW"
                                        ? "var(--safe, #059669)"
                                        : riskLevel === "MODERATE"
                                        ? "var(--low, #ca8a04)"
                                        : riskLevel === "HIGH"
                                        ? "var(--medium, #ea580c)"
                                        : "var(--high, #dc2626)"
                                }`,
                                boxShadow: "var(--shadow)",
                                borderRadius: "var(--radius-sm)",
                                padding: "16px 18px",
                                display: "flex",
                                flexDirection: "column",
                                gap: "12px",
                                position: "relative",
                                backdropFilter: "blur(14px)",
                                WebkitBackdropFilter: "blur(14px)",
                            }}
                        >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <span style={{ fontSize: "18px" }}>⚡</span>
                                    <strong style={{ fontSize: "15px", fontFamily: "var(--font-display)", fontWeight: 600, color: "var(--text)" }}>
                                        AI Coast Risk Prediction
                                    </strong>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                                    <span
                                        className={`poster-seal seal-${riskLevel.toLowerCase()}`}
                                        style={{ padding: "5px 14px", fontSize: "11.5px" }}
                                    >
                                        {riskLevel} RISK · {alertColour} ALERT
                                    </span>
                                </div>
                            </div>

                            {/* 📢 MOVABLE PREDICTION DESCRIPTION FROM RIGHT TO LEFT (MARQUEE) */}
                            <div
                                style={{
                                    background: "var(--card-soft, rgba(224, 244, 254, 0.9))",
                                    borderRadius: "10px",
                                    padding: "10px 14px",
                                    border: "1px solid var(--line-strong)",
                                    overflow: "hidden",
                                }}
                            >
                                <marquee
                                    behavior="scroll"
                                    direction="left"
                                    scrollamount="5"
                                    onMouseOver={(e) => e.target.stop()}
                                    onMouseOut={(e) => e.target.start()}
                                    style={{ display: "block", width: "100%", margin: 0, cursor: "pointer" }}
                                    title="Hover mouse to pause scrolling"
                                >
                                    <span style={{ color: "var(--text)", fontWeight: 700, fontSize: "13.5px", marginRight: "32px" }}>
                                        📢 {riskPrediction.english}
                                    </span>
                                    {riskPrediction.malayalam && (
                                        <span style={{ color: "var(--accent-dark)", fontWeight: 600, fontSize: "13px", marginRight: "32px" }}>
                                            🔔 {riskPrediction.malayalam}
                                        </span>
                                    )}
                                    <span style={{ color: "var(--muted)", fontSize: "12px", marginRight: "32px" }}>
                                        📍 Telemetry Sector: {riskPrediction.location || weather.location || "Kerala Coast"} | ML GradientBoosting + SHAP
                                    </span>
                                </marquee>
                            </div>
                        </div>
                    )}
                </div>
            ) : (
                <div className="weather-card empty-card">
                    <p className="message">Detecting live coast telemetry & AI risk…</p>
=======
                <div className="weather-card">
                    <div className="weather-main">
                        <p className="location">📍 {weather.location}</p>
                        <div className="temp">{weather.temp}°C</div>
                        <p className="condition">{weather.condition}</p>

                        <span className={`status ${safe ? "safe" : "danger"}`}>
                            {safe ? "✅ Safe to go to sea" : "⚠️ High Surge - Caution advised"}
                        </span>
                    </div>

                    <div className="weather-grid">
                        <div className="mini">
                            <span className="mini-icon">🌊</span>
                            <b>{weather.wave_height} m</b>
                            <small>Wave height</small>
                        </div>
                        <div className="mini">
                            <span className="mini-icon">💨</span>
                            <b>{weather.wind_speed} km/h</b>
                            <small>Wind speed</small>
                        </div>
                        <div className="mini">
                            <span className="mini-icon">💧</span>
                            <b>{weather.humidity}%</b>
                            <small>Humidity</small>
                        </div>
                        <div className="mini">
                            <span className="mini-icon">👁️</span>
                            <b>{weather.visibility} km</b>
                            <small>Visibility</small>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="weather-card empty-card">
                    <p className="message">Detecting live coastal telemetry…</p>
>>>>>>> origin/Salih
                </div>
            )}
        </section>
    );
}

<<<<<<< HEAD
export default WeatherCard;
=======
export default WeatherCard;
>>>>>>> origin/Salih
