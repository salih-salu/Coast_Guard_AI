<<<<<<< HEAD
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAllCoastalRiskAlerts, getContacts, getWeatherRiskPrediction } from "../services/api";
import { contacts as defaultContacts } from "../data/contacts";
import { getLiveWeatherByCoords } from "../services/weather_api";
import KeralaMap from "../components/KeralaMap";

const KOCHI = { lat: 9.9312, lon: 76.2673 };

const FALLBACK_WEATHER = {
  location: "Kochi, Kerala",
  temp: 29,
  condition: "Partly Cloudy",
  wave_height: 1.8,
  wind_speed: 24,
  humidity: 78,
  visibility: 10,
};

const FALLBACK_CONTACTS = [
  { icon: "⚓", name: "Indian Coast Guard (MRCC)", number: "1554", district: "Statewide" },
  { icon: "🚨", name: "State Coast Control Room", number: "1077", district: "Statewide" },
  { icon: "🚑", name: "Emergency Ambulance", number: "108", district: "Statewide" },
  { icon: "👮", name: "Coast Police Helpline", number: "1093", district: "Statewide" },
  { icon: "🔥", name: "Fire & Rescue Service", number: "101", district: "Statewide" },
  { icon: "📞", name: "National Emergency Number", number: "112", district: "Statewide" },
  { icon: "🏥", name: "District Disaster Cell", number: "0484-2423513", district: "Ernakulam" },
];

const TIPS = [
  {
    icon: "🌊",
    title: "Read the sea first",
    text: "Check wave height and wind before launching. Above 2.5 m waves or 35 km/h wind, stay ashore.",
  },
  {
    icon: "🦺",
    title: "Carry safety gear",
    text: "Wear a life jacket, keep a charged phone in a waterproof pouch and carry a whistle or flare.",
  },
  {
    icon: "🧭",
    title: "Share your route",
    text: "Tell someone on land where you are going and when you expect to return.",
  },
  {
    icon: "📡",
    title: "Follow official alerts",
    text: "Heed red and orange warnings from the Coast Guard and district control rooms.",
  },
];

const STATS = [
  { num: "590+", label: "km of Kerala coast" },
  { num: "9", label: "coast districts" },
  { num: "8", label: "monitored stations" },
  { num: "25", label: "coast beaches & harbours" },
];

const dashboardFor = (user) => {
  const role = (user?.role || "").toLowerCase();
  if (role === "admin") return "/admin";
  if (role === "user" || role === "citizen") return "/user";
  return "/volunteer";
};

function Home({ onSOS, onLogin, onRegister, currentUser }) {
  const [stationAlerts, setStationAlerts] = useState([]);
  const [weather, setWeather] = useState(null);
  const [riskPrediction, setRiskPrediction] = useState(null);
  const [usingDefaultLocation, setUsingDefaultLocation] = useState(false);
  const [contactsList, setContactsList] = useState(defaultContacts);
  const [showAllContacts, setShowAllContacts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [updatedAt, setUpdatedAt] = useState("");

  const loadWeather = useCallback(async (lat, lon) => {
    try {
      const live = await getLiveWeatherByCoords(lat, lon);
      setWeather(live);
      getWeatherRiskPrediction(lat, lon, live.location || live.district || "Kerala Coast")
        .then((res) => {
          if (res?.data) setRiskPrediction(res.data);
        })
        .catch(() => {});
    } catch (err) {
      console.warn("Weather unavailable, using fallback:", err);
      setWeather(FALLBACK_WEATHER);
    }
  }, []);

  const locate = useCallback(
    (explicit = false) => {
      const useDefault = async () => {
        setUsingDefaultLocation(true);
        await loadWeather(KOCHI.lat, KOCHI.lon);
      };
      if (!("geolocation" in navigator)) return useDefault();
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          setUsingDefaultLocation(false);
          await loadWeather(pos.coords.latitude, pos.coords.longitude);
        },
        async (err) => {
          console.warn(`GPS error ${err.code}: ${err.message}`);
          if (explicit) {
            alert("Location is blocked. Allow location access in your browser's address bar and try again.");
          }
          await useDefault();
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );
    },
    [loadWeather]
  );

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(false);
      locate(false);
      try {
        const [alertsRes, contactsRes] = await Promise.all([
          getAllCoastalRiskAlerts().catch(() => null),
          getContacts().catch(() => null),
        ]);
        const aData = alertsRes?.data?.alerts ?? alertsRes?.data ?? alertsRes;
        const cData = contactsRes?.data ?? contactsRes;
        if (Array.isArray(aData)) setStationAlerts(aData);
        setContactsList(
          Array.isArray(cData) && cData.length
            ? cData.map((item) => ({
                name: item.organization || item.name,
                number: item.phone || item.alternate_phone,
                district: item.district || "Statewide",
                icon:
                  item.category === "Medical"
                    ? "🚑"
                    : item.category === "Police"
                      ? "👮"
                      : "⚓",
              }))
            : FALLBACK_CONTACTS
        );
      } catch (err) {
        console.error("Data fetch error:", err);
        setError(true);
        setContactsList(FALLBACK_CONTACTS);
      } finally {
        setUpdatedAt(
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        );
        setLoading(false);
      }
    })();
  }, [locate]);

  const riskLevel = (riskPrediction?.data?.risk_level || riskPrediction?.risk_level || "LOW").toUpperCase();
  const alertColour = riskPrediction?.data?.alert_colour || riskPrediction?.alert_colour || "Green";
  const topFactors = riskPrediction?.data?.top_factors || riskPrediction?.top_factors || [];
  const conditions = riskPrediction?.data?.conditions || riskPrediction?.conditions || {};
  const highRiskCount = stationAlerts.filter((st) => {
    const lvl = (st?.data?.risk_level || st?.risk_level || "").toUpperCase();
    return lvl === "HIGH" || lvl === "SEVERE";
  }).length;

=======
import { useEffect, useState } from "react";
import { getAlerts, getContacts } from "../services/api";
import { contacts as defaultContacts } from "../data/contacts";
import { getLiveWeatherByCoords, getIpLocation } from "../services/weather_api";

function Home({ onSOS }) {
  const [alerts, setAlerts] = useState([]);
  const [weather, setWeather] = useState(null);
  const [contactsList, setContactsList] = useState(defaultContacts);
  const [showAllContacts, setShowAllContacts] = useState(false);
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(true);

  useEffect(() => {
    // 1. Fetch weather for given coordinates
    const loadWeatherForCoords = async (lat, lon) => {
      try {
        const liveWeather = await getLiveWeatherByCoords(lat, lon);
        setWeather(liveWeather);
      } catch (err) {
        console.warn("Could not fetch weather, using fallback:", err);
        setWeather({
          location: "Kochi (Kerala)",
          temp: 29,
          condition: "Partly Cloudy",
          wave_height: 1.8,
          wind_speed: 24,
          humidity: 78,
          visibility: 10,
        });
      }
    };
    // 2. GPS detection with reliable timeout and accuracy
    const requestDeviceLocation = () => {
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            console.log("GPS Position acquired:", pos.coords.latitude, pos.coords.longitude);
            setGpsEnabled(true);
            await loadWeatherForCoords(pos.coords.latitude, pos.coords.longitude);
          },
          (err) => {
            console.warn("GPS error code " + err.code + ": " + err.message);
            // Only consider disabled if user denied permission (code 1) or position unavailable
            setGpsEnabled(false);
            setWeather(null);
          },
          {
            enableHighAccuracy: false, // <-- Setting this false allows Windows Wi-Fi positioning (faster & reliable)
            timeout: 15000,            // <-- Give it 15 seconds to locate
            maximumAge: 300000,        // <-- Allow cached position up to 5 mins
          }
        );
      } else {
        setGpsEnabled(false);
        setWeather(null);
      }
    };

    requestDeviceLocation();

    // // 1. Fetch weather for given coordinates (GPS or default)
    // const loadWeatherForCoords = async (lat, lon) => {
    //   try {
    //     const liveWeather = await getLiveWeatherByCoords(lat, lon);
    //     setWeather(liveWeather);
    //   } catch (err) {
    //     console.warn("Could not fetch GPS live weather, using fallback:", err);
    //     setWeather({
    //       location: "Kochi, Kerala",
    //       temp: 29,
    //       condition: "Partly Cloudy",
    //       wave_height: 1.8,
    //       wind_speed: 24,
    //       humidity: 78,
    //       visibility: 10,
    //     });
    //   }
    // };

    // 2. Fetch Alerts and Contacts from Supabase Database
    const loadDbData = async () => {
      try {
        const [a, c] = await Promise.allSettled([getAlerts(), getContacts()]);

        // Parse Alerts
        if (a.status === "fulfilled" && Array.isArray(a.value?.data) && a.value.data.length > 0) {
          const formattedAlerts = a.value.data.map((item, idx) => ({
            id: item.alert_id || idx + 1,
            location: item.affected_district || item.area || "Kerala Coastal Area",
            risk: item.alert_level || "Medium",
            type: item.title || item.alert_type || "Weather Caution",
          }));
          setAlerts(formattedAlerts);
        } else {
          // Default fallback alerts if database table is empty
          setAlerts([
            { id: 1, location: "Marina Drive Ernakulam", risk: "High", type: "Rough waves" },
            { id: 2, location: "Kozhikode Beach", risk: "Medium", type: "Strong currents" },
            { id: 3, location: "Kollam Port", risk: "Low", type: "Minor debris" },
            { id: 4, location: "Thiruvananthapuram Coast", risk: "High", type: "High swell waves" },
          ]);
        }

        // Parse Contacts from Database
        if (c.status === "fulfilled" && Array.isArray(c.value?.data) && c.value.data.length > 0) {
          const formattedContacts = c.value.data.map((item) => ({
            name: item.organization || item.name,
            number: item.phone || item.alternate_phone,
            district: item.district || "Statewide",
            isNearest: false,
            icon: item.category === "Medical" ? "🚑" : item.category === "Police" ? "👮" : "⚓",
          }));
          setContactsList(formattedContacts);
        } else {
          // Fallback contacts with Coast Guard prioritized
          setContactsList([
            { icon: "⚓", name: "Indian Coast Guard (MRCC)", number: "1554", district: "Statewide" },
            { icon: "🚨", name: "State Coastal Control Room", number: "1077", district: "Statewide" },
            { icon: "🚑", name: "Emergency Ambulance", number: "108", district: "Statewide" },
            { icon: "👮", name: "Coastal Police Helpline", number: "1093", district: "Statewide" },
            { icon: "🔥", name: "Fire & Rescue Service", number: "101", district: "Statewide" },
            { icon: "📞", name: "National Emergency Number", number: "112", district: "Statewide" },
            { icon: "🏥", name: "District Disaster Cell", number: "0484-2423513", district: "Ernakulam" },
          ]);
        }
      } catch (err) {
        console.error("Database fetch error:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    loadDbData();

    // 3. Safe location finder: tries browser GPS -> falls back to IP-based location immediately
    // const detectLocation = async () => {
    //   let detected = false;

    //   if ("geolocation" in navigator) {
    //     navigator.geolocation.getCurrentPosition(
    //       async (pos) => {
    //         detected = true;
    //         await loadWeatherForCoords(pos.coords.latitude, pos.coords.longitude);
    //       },
    //       async (err) => {
    //         console.warn("GPS unavailable (" + err.message + "), switching to IP location...");
    //         const ipLoc = await getIpLocation();
    //         await loadWeatherForCoords(ipLoc.lat, ipLoc.lon, ipLoc.city);
    //       },
    //       { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 }
    //     );
    //   }

    //   // If browser doesn't prompt within 2.5s, trigger IP fallback so user never waits
    //   setTimeout(async () => {
    //     if (!detected && !weather) {
    //       const ipLoc = await getIpLocation();
    //       loadWeatherForCoords(ipLoc.lat, ipLoc.lon, ipLoc.city);
    //     }
    //   }, 2500);
    // };

    // detectLocation();
  }, []);

  // Helper to count alerts by risk category safely
  const count = (level) =>
    (alerts || []).filter(
      (a) => (a?.risk || "").toLowerCase() === (level || "").toLowerCase()
    ).length;

  // Sea safety condition check
>>>>>>> origin/Salih
  const safe =
    weather &&
    Number(weather.wave_height || 0) < 2.5 &&
    Number(weather.wind_speed || 0) < 35;

<<<<<<< HEAD
  const visibleContacts = showAllContacts ? contactsList : contactsList.slice(0, 6);
  const primary =
    contactsList.find((c) => (c.name || "").toLowerCase().includes("coast guard")) ||
    contactsList[0];

  const riskKey = riskLevel.toLowerCase();

  return (
    <>
      <main className="home-page site-home">
        {/* ========== FULL-BLEED HERO ========== */}
        <section className="site-hero" id="top">
          <div className="site-hero-bg" aria-hidden="true" />
          <div className="site-hero-overlay" aria-hidden="true" />
          <div className="container site-hero-inner">
            <div className="site-hero-copy">
              <h1>
                Navigating risk.
                <span>Delivering safety.</span>
              </h1>
              <div className="site-hero-actions">
                {!currentUser ? (
                  <>
                    <button className="btn btn-primary big" onClick={onRegister}>
                      Create account
                    </button>
                    <button className="btn btn-ghost big" onClick={onLogin}>
                      Login
                    </button>
                  </>
                ) : (
                  <Link to={dashboardFor(currentUser)} className="btn btn-primary big">
                    Open dashboard
                  </Link>
                )}
              </div>
            </div>

            <div className="site-hero-panel glass">
              <div className="panel-label">Live outlook</div>
              <div className={`panel-risk risk-${riskKey}`}>
                <span className="panel-risk-level">{riskLevel}</span>
                <span className="panel-risk-colour">{alertColour} alert</span>
              </div>
              <div className="panel-rows">
                <div className="panel-row">
                  <span>Last updated</span>
                  <b>{updatedAt || "–"}</b>
                </div>
                {weather && (
                  <>
                    <div className="panel-row">
                      <span>Sea state</span>
                      <b>
                        {weather.wave_height != null
                          ? `${weather.wave_height} m waves`
                          : weather.condition}
                      </b>
                    </div>
                    <div className="panel-row">
                      <span>Wind</span>
                      <b>
                        {weather.wind_speed != null
                          ? `${weather.wind_speed} km/h`
                          : "–"}
                      </b>
                    </div>
                  </>
                )}
              </div>
              {primary && (
                <a href={`tel:${primary.number}`} className="panel-call">
                  <div>
                    <small>{primary.name}</small>
                    <strong>📞 {primary.number}</strong>
                  </div>
                  <span className="panel-call-arrow">→</span>
                </a>
              )}
            </div>
          </div>
        </section>

        {/* ========== TRUST / STATS BAR ========== */}
        <section className="site-stats">
          <div className="container site-stats-grid">
            {STATS.map((s) => (
              <div key={s.label} className="site-stat">
                <span className="site-stat-num">{s.num}</span>
                <span className="site-stat-label">{s.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ========== ABOUT + IMAGE ========== */}
        <section className="container band site-about" id="about">
          <div className="site-about-grid">
            <div className="site-about-visual">
              <img
                src="/coast_desktop.jpg"
                alt="Kerala coast and sea"
                className="site-about-img"
              />
            </div>
            <div className="site-about-copy">
              <h2 className="section-title">Built for Kerala’s coast areas</h2>
              <p>
                Coast Guard AI monitors sea conditions across Kerala’s 9 coast districts —
                from Vizhinjam and Kollam in the south to Alappuzha, Kochi, Ponnani, Kozhikode,
                Kannur and Kasaragod in the north.
              </p>
              <p className="muted">
                Designed for local fishing communities, coast residents and beach visitors,
                supporting official INCOIS and district control room advisories.
              </p>
              <div className="site-about-actions">
                <a href="#weather" className="btn btn-primary">
                  View live conditions
                </a>
                <a href="#safety" className="btn btn-ghost">
                  Safety guidance
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ========== LIVE WEATHER ========== */}
        <section className="container band" id="weather">
          <div className="section-header split">
            <div>
              <h2 className="section-title">Coast conditions</h2>
              <p className="section-sub">
                {weather
                  ? `${weather.location}${usingDefaultLocation ? " (nearby estimate)" : ""}`
                  : "Loading your location…"}
              </p>
            </div>
            <button
              className="btn btn-ghost"
              onClick={() => locate(true)}
              title="Use your current location"
            >
              {usingDefaultLocation ? "Use my location" : "Refresh location"}
            </button>
          </div>

          {weather ? (
            <div className="site-weather-grid">
              <div className="glass site-weather-main">
                <div className="site-weather-temp">
                  <span className="temp-value">{weather.temp}°</span>
                  <span className="temp-unit">C</span>
                </div>
                <p className="site-weather-condition">{weather.condition}</p>
                <span className={`status-pill ${safe ? "safe" : "danger"}`}>
                  {safe ? "Conditions favourable" : "Exercise caution at sea"}
                </span>
              </div>
              <div className="site-weather-metrics">
                {[
                  { label: "Wave height", value: weather.wave_height != null ? `${weather.wave_height} m` : "–" },
                  { label: "Wind speed", value: weather.wind_speed != null ? `${weather.wind_speed} km/h` : "–" },
                  { label: "Humidity", value: weather.humidity != null ? `${weather.humidity}%` : "–" },
                  { label: "Visibility", value: weather.visibility != null ? `${weather.visibility} km` : "–" },
                ].map((m) => (
                  <div key={m.label} className="glass site-metric">
                    <span>{m.label}</span>
                    <b>{m.value}</b>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="message">Loading coast weather…</p>
          )}

          {/* Risk prediction poster */}
          {riskPrediction && (
            <div
              className={`prediction-poster glass poster-${riskKey} site-poster`}
              style={{ marginTop: 28 }}
            >
              <div className="poster-header">
                <div>
                  <h3 className="poster-title">Coast risk outlook</h3>
                  <p className="poster-meta">
                    {riskPrediction.english ||
                      riskPrediction?.data?.english ||
                      "Based on live weather and station models"}
                  </p>
                </div>
                <div className="poster-badge-group">
                  <span className={`poster-seal seal-${riskKey}`}>{riskLevel}</span>
                </div>
              </div>
              {(riskPrediction.malayalam || riskPrediction?.data?.malayalam) && (
                <p className="poster-ml" style={{ marginTop: 12, color: "var(--gold-sand)" }}>
                  {riskPrediction.malayalam || riskPrediction?.data?.malayalam}
                </p>
              )}
              {Object.keys(conditions).length > 0 && (
                <div className="poster-conditions" style={{ marginTop: 16 }}>
                  {Object.entries(conditions).map(([label, val]) => (
                    <div key={label} className="poster-cond-item">
                      <span>{label}</span>
                      <b>{String(val)}</b>
                    </div>
                  ))}
                </div>
              )}
              {topFactors.length > 0 && (
                <div className="poster-stations" style={{ marginTop: 16 }}>
                  <p className="poster-stations-title">Key factors</p>
                  <div className="poster-stations-grid">
                    {topFactors.slice(0, 6).map((f, i) => (
                      <div key={i} className="poster-station-chip">
                        <span>{typeof f === "string" ? f : f.name || f.factor || "Factor"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
=======
  return (
    <>
      {/* HERO SECTION */}
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <h1>
              Navigating Risk.
              <br />
              <span>Delivering Safety</span>
            </h1>

            <div className="hero-actions">
              <button className="btn btn-sos big" onClick={onSOS}>
                🚨 Emergency SOS
              </button>
              <a href="#alerts" className="btn btn-ghost">
                View Active Alerts
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* STATUS NOTICES */}
      {loading && <p className="message">Loading coastal telemetry…</p>}

      {error && (
        <p className="message error-message">
          ⚠️ Could not reach backend. Using cached local coastal data.
        </p>
      )}


      {/* DASHBOARD: LIVE WEATHER + CONTACTS */}
      <div className="container dashboard-layout">
        {/* LIVE GPS WEATHER SECTION */}
        <section className="dashboard-weather" id="weather">
          <div className="section-header">
            <h2 className="section-title">🌤️ Live Weather</h2>
          </div>

          {/* IF GPS IS OFF: Show Turn On Location Card */}
          {!gpsEnabled ? (
            <div
              className="weather-card"
              style={{
                textAlign: "center",
                padding: "36px 20px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: "var(--card)",
                border: "1px dashed var(--line)",
                borderRadius: "16px",
              }}
            >
              <div style={{ fontSize: "36px", marginBottom: "10px" }}>📡</div>
              <h3 style={{ fontSize: "18px", marginBottom: "6px" }}>Location is Turned Off</h3>
              <p className="muted" style={{ fontSize: "14px", maxWidth: "340px", margin: "0 auto 16px" }}>
                Please turn on your device GPS / allow location access to view real-time coastal weather and sea condition alerts.
              </p>
              <button
                className="btn btn-primary"
                onClick={() => {
                  navigator.geolocation?.getCurrentPosition(
                    async (pos) => {
                      setGpsEnabled(true);
                      await loadWeatherForCoords(pos.coords.latitude, pos.coords.longitude);
                    },
                    (err) => {
                      alert("Location error: " + err.message + ". Please allow location in your browser address bar.");
                    },
                    { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
                  );
                }}
              >
                Turn On Location 📍
              </button>
            </div>
          ) : weather ? (
            /* IF GPS IS ON: Show Complete Weather Details */
            <div className="weather-card">
              <div className="weather-main">
                <p className="location">📍 {weather.location}</p>
                <div className="temp">{weather.temp}°C</div>
                <p className="condition">{weather.condition}</p>

                <span className={`status ${safe ? "safe" : "danger"}`}>
                  {safe ? "✅ Safe to go to sea" : "⚠️ Not safe for sea travel"}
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

<<<<<<< HEAD
        {/* ========== MAP ========== */}
        <section className="container band" id="map">
          <div className="section-header">
            <h2 className="section-title">Kerala coast map</h2>
          </div>
          <div className="site-map-wrap glass">
            <KeralaMap
              embedded={true}
              userCoords={
                weather?.lat && weather?.lon
                  ? { lat: weather.lat, lon: weather.lon }
                  : null
              }
            />
          </div>
        </section>

        {/* ========== SAFETY TIPS ========== */}
        <section className="band site-safety" id="safety">
          <div className="container">
            <div className="section-header center">
              <h2 className="section-title">Safety guidance</h2>
            </div>
            <div className="site-tips-grid">
              {TIPS.map((t) => (
                <article key={t.title} className="glass site-tip-card">
                  <span className="site-tip-icon" aria-hidden="true">
                    {t.icon}
                  </span>
                  <h3>{t.title}</h3>
                  <p>{t.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ========== CONTACTS ========== */}
        <section className="container band" id="contacts">
          <div className="section-header split">
            <div>
              <h2 className="section-title">Emergency contacts</h2>
            </div>
            {contactsList.length > 6 && (
              <button
                className="btn btn-ghost"
                onClick={() => setShowAllContacts(!showAllContacts)}
              >
                {showAllContacts ? "Show less" : `Show all (${contactsList.length})`}
              </button>
            )}
          </div>
          <div className="site-contacts-grid">
            {visibleContacts.map((c, i) => (
              <a
                key={(c.name || "contact") + i}
                href={`tel:${c.number}`}
                className="glass site-contact-card"
              >
                <span className="site-contact-icon">{c.icon || "📞"}</span>
                <div>
                  <h4>{c.name}</h4>
                  <b>{c.number}</b>
                  {c.district && c.district !== "Statewide" && (
                    <small className="contact-district">📍 {c.district}</small>
=======
        {/* EMERGENCY CONTACTS */}
        <section className="dashboard-emergency" id="contacts">
          <div className="section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 className="section-title">📞 Emergency Contacts</h2>
            {contactsList.length > 5 && (
              <button
                className="btn btn-ghost"
                style={{ fontSize: "13px", padding: "4px 12px", border: "1px solid var(--line)" }}
                onClick={() => setShowAllContacts(!showAllContacts)}
              >
                {showAllContacts ? "Show Less ▲" : `See More (${contactsList.length - 5}) ▼`}
              </button>
            )}
          </div>

          <div className="contact-grid">
            {/* Slice only first 5 unless showAllContacts is true */}
            {(showAllContacts ? contactsList : contactsList.slice(0, 5)).map((c, i) => (
              <a key={(c.name || "contact") + i} href={`tel:${c.number}`} className="contact">
                <div className="icon">{c.icon || "📞"}</div>
                <div className="contact-details">
                  <h4>{c.name}</h4>
                  <b>{c.number}</b>
                  {c.district && c.district !== "Statewide" && (
                    <small style={{ color: "var(--accent)", fontSize: "11px", display: "block" }}>
                      📍 {c.district}
                    </small>
>>>>>>> origin/Salih
                  )}
                </div>
              </a>
            ))}
          </div>
        </section>
<<<<<<< HEAD

        {/* ========== CTA ========== */}
        <section className="container band" id="join">
          {currentUser ? (
            <div className="glass site-cta">
              <div>
                <h2 className="section-title">Welcome back, {currentUser.name}</h2>
                <p className="section-sub">
                  Your dashboard has alerts, requests and updates for your role.
                </p>
              </div>
              <Link to={dashboardFor(currentUser)} className="btn btn-primary big">
                Open dashboard
              </Link>
            </div>
          ) : (
            <div className="glass site-cta site-cta-split">
              <div className="site-cta-visual">
                <img
                  src="/coast_bg.jpg"
                  alt="Coast waters"
                  className="site-cta-img"
                />
              </div>
              <div className="site-cta-copy">
                <h2 className="section-title">Register as citizen or volunteer</h2>
                <p>
                  Create an account to receive tailored alerts, report incidents and
                  coordinate with rescue teams along the Kerala coast.
                </p>
                <div className="site-hero-actions">
                  <button className="btn btn-primary big" onClick={onRegister}>
                    Register free
                  </button>
                  <button className="btn btn-ghost big" onClick={onLogin}>
                    Already have an account?
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* ========== FOOTER ========== */}
      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <p className="footer-brand">
              Coast Guard <span>AI</span>
            </p>
            <p className="muted small">
              Coast disaster alerts and rescue coordination for Kerala.
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <a href="#weather">Weather</a>
            <a href="#map">Map</a>
            <a href="#contacts">Contacts</a>
            <a href="#safety">Safety guide</a>
          </div>
          <div>
            <h4>Coast Helplines</h4>
            <a href="tel:112">National emergency · 112</a>
            <a href="tel:1554">Coast Guard · 1554</a>
            <a href="tel:108">Ambulance · 108</a>
          </div>
        </div>
        <p className="footer-note">
          This platform supports, but does not replace, official advisories. © 2026
          Coast Guard AI.
        </p>
=======
      </div>

      {/* ACTIVE ALERTS LIST */}
      {!loading && (
        <section className="container block" id="alerts">
          <div
            className="section-header"
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}
          >
            <h2 className="section-title" style={{ margin: 0 }}>🚨 Active Alerts for Coastal Areas</h2>
            {alerts.length > 6 && (
              <button
                className="btn btn-ghost"
                style={{ fontSize: "13px", padding: "6px 14px", border: "1px solid var(--line)" }}
                onClick={() => setShowAllAlerts(!showAllAlerts)}
              >
                {showAllAlerts ? "Show Less ▲" : `Show More (${alerts.length - 6}) ▼`}
              </button>
            )}
          </div>

          <div className="stats">
            <div className="stat">
              <div className="num">{alerts.length}</div>
              <div className="label">Total Alerts</div>
            </div>
            <div className="stat high">
              <div className="num">{count("High")}</div>
              <div className="label">High Risk</div>
            </div>
            <div className="stat medium">
              <div className="num">{count("Medium")}</div>
              <div className="label">Medium Risk</div>
            </div>
            <div className="stat low">
              <div className="num">{count("Low")}</div>
              <div className="label">Low Risk</div>
            </div>
          </div>

          <div
            className="alert-grid"
            style={{
              maxHeight: showAllAlerts ? "none" : "360px",
              overflowY: "auto",
              paddingRight: "4px",
            }}
          >
            {alerts.map((a) => {
              const riskKey = (a.risk || "medium").toLowerCase();
              return (
                <div key={a.id} className={`alert-card ${riskKey}`}>
                  <div className="alert-top">
                    <h4>📍 {a.location}</h4>
                    <span className={`risk ${riskKey}`}>
                      {(a.risk || "MEDIUM").toUpperCase()}
                    </span>
                  </div>
                  <p>{a.type}</p>
                </div>
              );
            })}
          </div>

          {alerts.length > 6 && !showAllAlerts && (
            <div style={{ textAlign: "center", marginTop: "14px" }}>
              <button
                className="btn btn-ghost"
                style={{ fontSize: "13px", padding: "6px 16px", border: "1px solid var(--line)", borderRadius: "999px" }}
                onClick={() => setShowAllAlerts(true)}
              >
                Show All {alerts.length} Alerts ▼
              </button>
            </div>
          )}
        </section>
      )}

      {/* FOOTER */}
      <footer className="footer">
        © 2026 Coastal Guard AI. All rights reserved.
>>>>>>> origin/Salih
      </footer>
    </>
  );
}

<<<<<<< HEAD
export default Home;
=======
export default Home;
>>>>>>> origin/Salih
