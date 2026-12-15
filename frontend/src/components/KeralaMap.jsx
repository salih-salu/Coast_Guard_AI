import { useState, useEffect, useRef } from "react";
import { getAllCoastalRiskAlerts } from "../services/api";

const STATION_TO_DISTRICTS = {
  Kasaragod: ["Kasaragod"],
  Kannur: ["Kannur"],
  Kozhikode: ["Kozhikode"],
  Ponnani: ["Malappuram", "Thrissur"],
  Kochi: ["Ernakulam"],
  Alappuzha: ["Alappuzha"],
  Kollam: ["Kollam"],
  Thiruvananthapuram: ["Thiruvananthapuram"],
};

const formatMlRisk = (level) => {
  const upper = (level || "LOW").toUpperCase();
  if (upper === "SEVERE" || upper === "HIGH") return "High";
  if (upper === "MODERATE") return "Moderate";
  return "Low";
};

const DISTRICTS = {
  Kasaragod: { risk: "High", waves: "2.8m", wind: "38 km/h", status: "High surge advisory" },
  Kannur: { risk: "High", waves: "2.7m", wind: "35 km/h", status: "Strong inshore rip currents" },
  Kozhikode: { risk: "High", waves: "2.6m", wind: "32 km/h", status: "Rough sea alert near beach" },
  Malappuram: { risk: "High", waves: "2.5m", wind: "30 km/h", status: "High tidal swell" },
  Thrissur: { risk: "Moderate", waves: "2.0m", wind: "24 km/h", status: "Moderate sea condition" },
  Ernakulam: { risk: "Moderate", waves: "1.9m", wind: "22 km/h", status: "Caution for small craft" },
  Alappuzha: { risk: "Moderate", waves: "1.8m", wind: "20 km/h", status: "Safe inside harbour lines" },
  Kollam: { risk: "Low", waves: "1.3m", wind: "16 km/h", status: "Normal waves" },
  Thiruvananthapuram: { risk: "Low", waves: "1.4m", wind: "17 km/h", status: "Safe for visitors" },
};

const COASTAL_LOCATIONS = [
  { name: "Vizhinjam", district: "Thiruvananthapuram", lat: 8.3745, lon: 76.9919 },
  { name: "Poovar", district: "Thiruvananthapuram", lat: 8.3178, lon: 77.0757 },
  { name: "Valiathura", district: "Thiruvananthapuram", lat: 8.4604, lon: 76.9396 },
  { name: "Shanghumugham", district: "Thiruvananthapuram", lat: 8.4776, lon: 76.9128 },
  { name: "Varkala", district: "Thiruvananthapuram", lat: 8.7330, lon: 76.7040 },
  { name: "Kollam Beach", district: "Kollam", lat: 8.8768, lon: 76.5897 },
  { name: "Neendakara", district: "Kollam", lat: 8.9390, lon: 76.5380 },
  { name: "Azheekal", district: "Kollam", lat: 9.1040, lon: 76.4780 },
  { name: "Alappuzha Beach", district: "Alappuzha", lat: 9.4900, lon: 76.3220 },
  { name: "Arthunkal", district: "Alappuzha", lat: 9.6710, lon: 76.2990 },
  { name: "Chellanam", district: "Ernakulam", lat: 9.8100, lon: 76.2660 },
  { name: "Fort Kochi", district: "Ernakulam", lat: 9.9658, lon: 76.2421 },
  { name: "Cherai Beach", district: "Ernakulam", lat: 10.1420, lon: 76.1790 },
  { name: "Munambam", district: "Ernakulam", lat: 10.1770, lon: 76.1720 },
  { name: "Kodungallur", district: "Thrissur", lat: 10.2100, lon: 76.1750 },
  { name: "Chavakkad", district: "Thrissur", lat: 10.5850, lon: 76.0010 },
  { name: "Ponnani", district: "Malappuram", lat: 10.7700, lon: 75.9200 },
  { name: "Tanur", district: "Malappuram", lat: 10.9680, lon: 75.8710 },
  { name: "Beypore", district: "Kozhikode", lat: 11.1700, lon: 75.8070 },
  { name: "Kozhikode Beach", district: "Kozhikode", lat: 11.2620, lon: 75.7680 },
  { name: "Koyilandy", district: "Kozhikode", lat: 11.4340, lon: 75.6930 },
  { name: "Vadakara", district: "Kozhikode", lat: 11.6030, lon: 75.5890 },
  { name: "Thalassery", district: "Kannur", lat: 11.7480, lon: 75.4900 },
  { name: "Kannur Beach", district: "Kannur", lat: 11.8745, lon: 75.3704 },
  { name: "Bekal", district: "Kasaragod", lat: 12.3920, lon: 75.0320 },
].map((loc) => ({ ...DISTRICTS[loc.district], ...loc }));

const OUTSIDE_COLOR = "#eaf7fb";
const OUTSIDE_OPACITY = 0.72;
const BORDER_COLOR = "#2a9ab5";

const riskColor = (risk) =>
  risk === "High" ? "#f58a74" : risk === "Moderate" ? "#ebb450" : "#5fd4a0";

function KeralaMap({ embedded = false, userCoords = null }) {
  const [open, setOpen] = useState(false);
  const [mlDistricts, setMlDistricts] = useState(DISTRICTS);
  const [selectedZone, setSelectedZone] = useState(COASTAL_LOCATIONS.find((l) => l.name === "Fort Kochi"));
  const [mapType, setMapType] = useState("roadmap");
  const [liveCoords, setLiveCoords] = useState(userCoords);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const userMarkerRef = useRef(null);
  const stationMarkersRef = useRef([]);

  useEffect(() => {
    if (userCoords && userCoords.lat && userCoords.lon) {
      setLiveCoords(userCoords);
    }
  }, [userCoords]);

  const isVisible = embedded || open;

  // Fetch live ML risk predictions for all 8 coastal stations
  useEffect(() => {
    if (!isVisible) return;
    let active = true;
    getAllCoastalRiskAlerts()
      .then((res) => {
        if (!active || !Array.isArray(res?.data?.alerts)) return;
        const nextDistricts = { ...DISTRICTS };
        res.data.alerts.forEach((alert) => {
          const station = alert?.location || alert?.data?.location;
          const mappedDistricts = STATION_TO_DISTRICTS[station] || [];
          const cond = alert?.data?.conditions || {};
          const level = alert?.data?.risk_level || "LOW";
          const colour = alert?.data?.alert_colour || "Green";
          const risk = formatMlRisk(level);
          const waves = cond["wave height"] || nextDistricts[mappedDistricts[0]]?.waves || "1.2 m";
          const wind = cond["wind speed"] || nextDistricts[mappedDistricts[0]]?.wind || "16 km/h";
          const status = `${level} (${colour} alert) · ${waves} waves`;
          mappedDistricts.forEach((dist) => {
            nextDistricts[dist] = { risk, waves, wind, status };
          });
        });
        setMlDistricts(nextDistricts);
        setSelectedZone((prev) =>
          prev && nextDistricts[prev.district]
            ? { ...prev, ...nextDistricts[prev.district] }
            : prev
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isVisible]);

  const changeTileLayer = (type) => {
    setMapType(type);
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(
      type === "satellite"
        ? "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
        : "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
    );
  };

  useEffect(() => {
    if (!isVisible) return;
    let isMounted = true;

    const initMap = async () => {
      if (!document.getElementById("leaflet-css")) {
        const link = document.createElement("link");
        link.id = "leaflet-css";
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }

      if (!window.L) {
        await new Promise((resolve) => {
          const script = document.createElement("script");
          script.id = "leaflet-js";
          script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
          script.onload = resolve;
          document.head.appendChild(script);
        });
      }

      if (!isMounted || !mapContainerRef.current || mapInstanceRef.current) return;

      const L = window.L;

      const keralaBounds = [
        [8.15, 74.85],
        [12.85, 77.40],
      ];

      const map = L.map(mapContainerRef.current, {
        maxBounds: [
          [7.8, 74.0],
          [13.2, 78.0],
        ],
        maxBoundsViscosity: 0.95,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      map.fitBounds(keralaBounds, { padding: [15, 15] });
      map.setMinZoom(map.getZoom() - 1);
      map.setMaxZoom(13);

      tileLayerRef.current = L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        attribution: "© Google Maps",
        subdomains: ["mt0", "mt1", "mt2", "mt3"],
      }).addTo(map);

      // Mask outside Kerala
      map.createPane("keralaMask");
      const pane = map.getPane("keralaMask");
      if (pane) {
        pane.style.zIndex = 450;
        pane.style.pointerEvents = "none";
      }

      try {
        const res = await fetch("https://raw.githubusercontent.com/geohacker/kerala/master/kerala.geojson");
        const keralaGeo = await res.json();

        const worldRing = [
          [-90, -180],
          [-90, 180],
          [90, 180],
          [90, -180],
          [-90, -180],
        ];

        const rawCoords = keralaGeo.features[0].geometry.coordinates;
        const keralaRings =
          keralaGeo.features[0].geometry.type === "Polygon"
            ? rawCoords.map((ring) => ring.map(([lon, lat]) => [lat, lon]))
            : rawCoords.flatMap((poly) => poly.map((ring) => ring.map(([lon, lat]) => [lat, lon])));

        L.polygon([worldRing, ...keralaRings], {
          pane: "keralaMask",
          color: "transparent",
          fillColor: OUTSIDE_COLOR,
          fillOpacity: OUTSIDE_OPACITY,
          stroke: false,
        }).addTo(map);

        L.geoJSON(keralaGeo, {
          pane: "keralaMask",
          style: {
            color: BORDER_COLOR,
            weight: 2,
            opacity: 0.85,
            fillOpacity: 0,
          },
        }).addTo(map);
      } catch (e) {
        console.warn("Could not load boundary geojson:", e);
      }

      // Add Pins
      stationMarkersRef.current = [];
      COASTAL_LOCATIONS.forEach((baseLoc) => {
        const loc = { ...baseLoc, ...(mlDistricts[baseLoc.district] || {}) };
        const color = riskColor(loc.risk);
        const icon = L.divIcon({
          className: "custom-map-pin",
          html: `<div style="background:${color};width:12px;height:12px;border-radius:50%;border:2px solid #ffffff;box-shadow:0 0 8px ${color}"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });

        const marker = L.marker([loc.lat, loc.lon], { icon }).addTo(map);
        marker.on("click", () => setSelectedZone({ ...baseLoc, ...(mlDistricts[baseLoc.district] || {}) }));
        marker.bindTooltip(`${loc.name}`, {
          permanent: false,
          direction: "top",
          offset: [0, -8],
          className: "coastal-label",
        });
        stationMarkersRef.current.push({ marker, baseLoc });
      });

      // Function to place/update live user marker on the map
      const updateLiveUserPin = (lat, lon) => {
        if (!mapInstanceRef.current || !window.L) return;
        const L = window.L;
        if (lat < 8.15 || lat > 12.85 || lon < 74.8 || lon > 77.4) return;

        if (userMarkerRef.current) {
          userMarkerRef.current.setLatLng([lat, lon]);
        } else {
          const liveIcon = L.divIcon({
            className: "custom-live-user",
            html: `<div class="live-user-pin"><div class="live-user-pulse"></div></div>`,
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          });
          userMarkerRef.current = L.marker([lat, lon], { icon: liveIcon, zIndexOffset: 1000 }).addTo(mapInstanceRef.current);
          userMarkerRef.current.bindTooltip("📍 You Are Here", {
            permanent: true,
            direction: "top",
            offset: [0, -10],
            className: "live-user-label",
          });
          userMarkerRef.current.on("click", () => {
            setSelectedZone({
              name: "Your Live Location",
              district: "Current Coordinates",
              risk: "Low",
              waves: "Live",
              wind: "Live",
              status: `Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}`,
            });
          });
        }
      };

      // If coordinates passed from Home, use them immediately
      if (liveCoords && liveCoords.lat && liveCoords.lon) {
        updateLiveUserPin(liveCoords.lat, liveCoords.lon);
      }

      // Live GPS beacon with high accuracy
      if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const userLat = pos.coords.latitude;
            const userLon = pos.coords.longitude;
            setLiveCoords({ lat: userLat, lon: userLon });
            updateLiveUserPin(userLat, userLon);
          },
          (err) => {
            console.warn("Map GPS tracking fallback:", err.message);
          },
          { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
        );
      }

      mapInstanceRef.current = map;
      setTimeout(() => map.invalidateSize(), 80);
    };

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        tileLayerRef.current = null;
        stationMarkersRef.current = [];
      }
    };
  }, [isVisible]);

  // Update station marker colors & click data when live ML predictions arrive
  useEffect(() => {
    if (!window.L || stationMarkersRef.current.length === 0) return;
    const L = window.L;
    stationMarkersRef.current.forEach(({ marker, baseLoc }) => {
      const updated = { ...baseLoc, ...(mlDistricts[baseLoc.district] || {}) };
      const color = riskColor(updated.risk);
      marker.setIcon(
        L.divIcon({
          className: "custom-map-pin",
          html: `<div style="background:${color};width:12px;height:12px;border-radius:50%;border:2px solid #ffffff;box-shadow:0 0 8px ${color}"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        })
      );
      marker.off("click");
      marker.on("click", () => setSelectedZone(updated));
    });
  }, [mlDistricts]);

  // Embedded View (Rendered directly in top hero/section of Home page)
  if (embedded) {
    return (
      <div className="embedded-kerala-map glass" style={{ padding: "16px", borderRadius: "var(--radius)", position: "relative", overflow: "hidden" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "17px", fontFamily: "var(--font-display)", color: "var(--text)" }}>
              Explore the Kerala coast
            </h3>
          </div>
          <div className="map-type-toggle">
            <button className={mapType === "roadmap" ? "active" : ""} onClick={() => changeTileLayer("roadmap")}>
              Map
            </button>
            <button className={mapType === "satellite" ? "active" : ""} onClick={() => changeTileLayer("satellite")}>
              Satellite
            </button>
          </div>
        </div>

        <div style={{ position: "relative", height: "420px", borderRadius: "var(--radius-sm)", overflow: "hidden", border: "1px solid var(--line)" }}>
          <div ref={mapContainerRef} style={{ width: "100%", height: "100%", background: "#06302c" }} />

          {selectedZone && (
            <div
              className="glass"
              style={{
                position: "absolute",
                bottom: "14px",
                left: "14px",
                right: "14px",
                maxWidth: "380px",
                padding: "12px 16px",
                borderRadius: "14px",
                zIndex: 500,
                background: "rgba(4, 38, 34, 0.92)",
                border: "1px solid var(--line-strong)",
                boxShadow: "0 10px 25px rgba(0,0,0,0.5)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                <b style={{ fontSize: "14.5px", color: "var(--text)" }}>📍 {selectedZone.name}</b>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: "999px",
                    background: riskColor(selectedZone.risk),
                    color: "#031a18",
                  }}
                >
                  ● {(selectedZone.risk || "NORMAL").toUpperCase()}
                </span>
              </div>
              <p className="muted" style={{ fontSize: "12.5px", margin: 0 }}>
                {selectedZone.district} · {selectedZone.status || "Normal conditions"}
              </p>
              <div style={{ display: "flex", gap: "14px", marginTop: "6px", fontSize: "12px", color: "var(--accent-aqua)" }}>
                <span>🌊 Waves: <b>{selectedZone.waves || "1.6m"}</b></span>
                <span>💨 Wind: <b>{selectedZone.wind || "22 km/h"}</b></span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Floating modal view for other pages if triggered
  return (
    <>
      {open && (
        <div className="kerala-real-map-modal">
          <div className="map-modal-header">
            <div>
              <h3>Kerala coast map</h3>
              <small>Explore coastal stations and safety updates.</small>
            </div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <div className="map-type-toggle">
                <button className={mapType === "roadmap" ? "active" : ""} onClick={() => changeTileLayer("roadmap")}>
                  Map
                </button>
                <button className={mapType === "satellite" ? "active" : ""} onClick={() => changeTileLayer("satellite")}>
                  Satellite
                </button>
              </div>
              <button className="map-modal-close" type="button" aria-label="Close coast map" onClick={() => setOpen(false)}>×</button>
            </div>
          </div>

          <div className="map-modal-content">
            <div ref={mapContainerRef} className="real-map-canvas" />
          </div>
        </div>
      )}

      <button
        className="kerala-map-fab"
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={open ? "Close Kerala coast map" : "Open Kerala coast map"}
        aria-expanded={open}
        title={open ? "Close Kerala coast map" : "Open Kerala coast map"}
      >
        {open ? (
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="m18 6-12 12M6 6l12 12" />
          </svg>
        ) : (
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
            <path d="M9 3v15m6-12v15" />
          </svg>
        )}
      </button>
    </>
  );
}

export default KeralaMap;
