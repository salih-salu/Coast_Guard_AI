import axios from "axios";

// FastAPI backend (port 8000)
<<<<<<< HEAD
// Uses dynamic host: automatically detects whatever IP/hostname you use in browser
// (e.g. localhost, 192.168.x.x, Wi-Fi IP, or custom domain) and points to port 8000.
const hostname = typeof window !== "undefined" ? window.location.hostname : "localhost";
const baseURL = `http://${hostname}:8000`;

const api = axios.create({
  baseURL,
  timeout: 60000, // 60 seconds to allow local LLM inference
});

api.interceptors.request.use((config) => {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem("user") : null;
    if (raw) {
      const u = JSON.parse(raw);
      if (u?.user_id != null) config.headers["X-User-Id"] = String(u.user_id);
      if (u?.role) config.headers["X-User-Role"] = String(u.role);
    }
  } catch {
    // ignore invalid localStorage
  }
  return config;
=======
// Uses dynamic host: if on localhost/127.0.0.1, connects to localhost:8000,
// otherwise uses your current Wi-Fi LAN IP (192.168.1.8) for phone access.
const hostname = typeof window !== "undefined" ? window.location.hostname : "localhost";
const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
const baseURL = isLocal ? "http://localhost:8000" : `http://${hostname}:8000`;

const api = axios.create({
  baseURL,
  timeout: 8000,
>>>>>>> origin/Salih
});

export const getHealthCheck = () => api.get("/health");
export const getAlerts = () => api.get("/alerts");
export const createAlert = (data) => api.post("/alerts", data);
<<<<<<< HEAD
export const deactivateAlert = (alertId) => api.patch(`/alerts/${alertId}/deactivate`);
=======
>>>>>>> origin/Salih
export const getContacts = (district = "") =>
  api.get(district ? `/contacts?district=${district}` : "/contacts");
export const sendSOS = (data) => api.post("/sos", data);
export const getSOSAlerts = (phone = "", email = "") => {
  const params = new URLSearchParams();
  if (phone) params.append("phone", phone);
  if (email) params.append("email", email);
  const q = params.toString();
  return api.get(q ? `/sos/alerts?${q}` : "/sos/alerts");
};
export const updateSOSStatus = (id, status, note = "") =>
  api.post(`/sos/${id}/status`, { status, note });
export const registerUser = (data) => api.post("/users/register", data);
export const loginUser = (data) => api.post("/users/login", data);
export const setUserDutyStatus = (emailOrId, onDuty) =>
  api.post("/users/status/duty", { email: emailOrId, on_duty: onDuty });
<<<<<<< HEAD
export const updateUserRole = (userId, role) =>
  api.patch(`/users/${userId}/role`, { role });
export const updateUserActive = (userId, isActive) =>
  api.patch(`/users/${userId}/active`, { is_active: isActive });
export const getLocations = () => api.get("/locations");
export const getAdminStats = () => api.get("/admin/stats");
export const getNearbyVolunteers = (incidentId) =>
  api.get(`/volunteers/nearby/${incidentId}`);
export const assignVolunteer = (incidentId, volunteerId) =>
  api.post("/assignments", { incident_id: incidentId, volunteer_id: volunteerId });
export const getShelters = () => api.get("/shelters");
export const createShelter = (data) => api.post("/shelters", data);
export const updateShelterOccupancy = (shelterId, currentOccupancy) =>
  api.patch(`/shelters/${shelterId}/occupancy`, { current_occupancy: currentOccupancy });
export const sendDirectMessage = (data) => api.post("/messages", data);

export const getWeatherRiskPrediction = (lat, lon, place = "") => {
  const params = new URLSearchParams();
  if (lat != null) params.append("lat", lat);
  if (lon != null) params.append("lon", lon);
  if (place) params.append("place", place);
  const q = params.toString();
  return api.get(q ? `/weather/risk-prediction?${q}` : "/weather/risk-prediction");
};

export const getAllCoastalRiskAlerts = (force = false) =>
  api.get(`/weather/risk-alerts-all${force ? "?force=true" : ""}`);

export default api;

export const sendChatMessage = (message) => api.post("/chat", { message });
=======
export const getLocations = () => api.get("/locations");

export default api;
>>>>>>> origin/Salih
