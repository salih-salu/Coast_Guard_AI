import axios from "axios";

<<<<<<< HEAD
=======


>>>>>>> origin/Salih
// Validates whether coordinates are inside Kerala
export const isInsideKerala = (lat, lon) => {
    return lat >= 8.15 && lat <= 12.85 && lon >= 74.8 && lon <= 77.4;
};

<<<<<<< HEAD
/**
 * High-accuracy reverse geocoder to extract village/town/city and district accurately.
 * Tests OpenStreetMap Nominatim first (which has detailed Kerala Panchayats & Villages like Arookutty),
 * then falls back to BigDataCloud.
 */
export const reverseGeocode = async (lat, lon) => {
    // 1. OpenStreetMap Nominatim (Accurate to village / grama panchayat level)
    try {
        const osmUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
        const res = await axios.get(osmUrl, {
            headers: {
                "User-Agent": "CoastalGuardKeralaAI/3.0 (coastal-safety-kerala)",
                "Accept-Language": "en",
            },
            timeout: 4500,
        });
        if (res.data?.address) {
            const addr = res.data.address;
            // Detailed hierarchy: Village/Panchayat > Town > Suburb > City > County > District
            const specificPlace =
                addr.village ||
                addr.town ||
                addr.suburb ||
                addr.city ||
                addr.municipality ||
                addr.hamlet ||
                addr.neighbourhood ||
                "";
            const district = addr.state_district || addr.county || "";

            let displayPlace = specificPlace;
            if (specificPlace && district && !specificPlace.toLowerCase().includes(district.toLowerCase())) {
                displayPlace = `${specificPlace}, ${district}`;
            } else if (!displayPlace && district) {
                displayPlace = district;
            }

            if (displayPlace) {
                return {
                    place: displayPlace,
                    district: district || specificPlace,
                };
            }
        }
    } catch (e) {
        console.warn("Nominatim reverse geocode fallback:", e);
    }

    // 2. BigDataCloud Fallback (Locality / Administrative hierarchy)
    try {
        const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
        const res = await axios.get(bdcUrl, { timeout: 4500 });
        if (res.data) {
            const admin = res.data.localityInfo?.administrative || [];
            // Look for panchayat, taluk, or village names in admin array
            let localName = "";
            let distName = "";
            for (const item of admin) {
                const name = item.name || "";
                if (item.order >= 6 && !localName) {
                    localName = name.replace(/(Grama Panchayat|Panchayat|Taluk)/gi, "").trim();
                }
                if (name.toLowerCase().includes("district") && !distName) {
                    distName = name.replace(/district/gi, "").trim();
                }
            }

            const locality = localName || res.data.locality || res.data.city || "";
            const district = distName || res.data.principalSubdivision || "";

            let displayPlace = locality;
            if (locality && district && !locality.toLowerCase().includes(district.toLowerCase())) {
                displayPlace = `${locality}, ${district}`;
            }

            if (displayPlace) {
                return {
                    place: displayPlace,
                    district: district || locality,
                };
            }
        }
    } catch (e) {
        console.warn("BigDataCloud reverse geocode fallback:", e);
    }

    return null;
};

/**
 * Fetches live weather, sea wave conditions, and the exact place name
 */
export const getLiveWeatherByCoords = async (lat, lon, knownCity = "") => {
    const isKerala = isInsideKerala(lat, lon);
    const targetLat = lat != null ? lat : 9.9312;
    const targetLon = lon != null ? lon : 76.2673;

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${targetLat}&longitude=${targetLon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,visibility`;
    const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${targetLat}&longitude=${targetLon}&current=wave_height`;

    const [wRes, mRes, geoResult] = await Promise.allSettled([
        axios.get(weatherUrl, { timeout: 8000 }),
        axios.get(marineUrl, { timeout: 8000 }),
        reverseGeocode(targetLat, targetLon),
    ]);

    const current = wRes.status === "fulfilled" ? wRes.value.data?.current || {} : {};
    const marineCurrent = mRes.status === "fulfilled" ? mRes.value.data?.current || {} : {};

    let resolved = geoResult.status === "fulfilled" ? geoResult.value : null;

    let exactLocation = knownCity || "";
    let userDistrict = "";

    if (resolved) {
        exactLocation = resolved.place;
        userDistrict = resolved.district;
    }

    if (!exactLocation) {
        exactLocation = isKerala ? "Kerala Coast" : "Current Location";
=======

/**
 * 1. Fallback IP-based location detector (works instantly even if browser GPS is blocked/timed out)
 */
export const getIpLocation = async () => {
    try {
        const res = await axios.get("https://ipapi.co/json/", { timeout: 4000 });
        if (res.data && res.data.latitude && res.data.longitude) {
            return {
                lat: res.data.latitude,
                lon: res.data.longitude,
                city: res.data.city || res.data.region || "Kochi",
                district: res.data.region || "Kerala",
            };
        }
    } catch (err) {
        console.warn("IP location fallback error:", err);
    }
    // Default Kerala coastal coordinates
    return { lat: 9.9312, lon: 76.2673, city: "Kochi", district: "Ernakulam" };
};

/**
 * 2. Fetches live weather, sea wave conditions, and the exact place name
 */
export const getLiveWeatherByCoords = async (lat, lon, knownCity = "") => {
    // If coordinates are outside Kerala, default to Kochi, Kerala
    let targetLat = lat;
    let targetLon = lon;
    let isKerala = isInsideKerala(lat, lon);

    if (!isKerala) {
        targetLat = 9.9312;
        targetLon = 76.2673;
    }

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${targetLat}&longitude=${targetLon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,visibility`;
    const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${targetLat}&longitude=${targetLon}&current=wave_height`;
    const reverseGeoUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${targetLat}&lon=${targetLon}`;

    const [wRes, mRes, geoRes] = await Promise.allSettled([
        axios.get(weatherUrl),
        axios.get(marineUrl),
        axios.get(reverseGeoUrl, {
            headers: { "Accept-Language": "en" },
            timeout: 3000,
        }),
    ]);

    const current = wRes.status === "fulfilled" ? wRes.value.data.current : {};
    const marineCurrent = mRes.status === "fulfilled" ? mRes.value.data.current : {};

    let exactLocation = isKerala ? (knownCity || "Kerala Coast") : "Kochi (Kerala)";
    let userDistrict = isKerala ? "" : "Ernakulam";

    if (isKerala && geoRes.status === "fulfilled" && geoRes.value.data?.address) {
        const addr = geoRes.value.data.address;
        userDistrict = addr.state_district || addr.county || "";
        exactLocation =
            addr.city ||
            addr.town ||
            addr.suburb ||
            addr.village ||
            userDistrict ||
            "Kerala Coast";
>>>>>>> origin/Salih
    }

    return {
        location: exactLocation,
        district: userDistrict,
        isKerala,
<<<<<<< HEAD
        lat: targetLat,
        lon: targetLon,
        temp: Math.round(current.temperature_2m ?? 29),
        condition: (current.weather_code ?? 0) <= 3 ? "Clear / Partly Cloudy" : "Overcast / Rain",
        wave_height: marineCurrent.wave_height ?? 1.4,
        wind_speed: Math.round(current.wind_speed_10m ?? 18),
        humidity: current.relative_humidity_2m ?? 75,
        visibility: current.visibility ? (current.visibility / 1000).toFixed(1) : 10,
    };
};
=======
        temp: Math.round(current.temperature_2m ?? 29),
        condition: current.weather_code <= 3 ? "Clear / Partly Cloudy" : "Overcast / Rain",
        wave_height: marineCurrent.wave_height ?? 1.6,
        wind_speed: Math.round(current.wind_speed_10m ?? 20),
        humidity: current.relative_humidity_2m ?? 75,
        visibility: current.visibility ? (current.visibility / 1000).toFixed(1) : 10,
    };
};
>>>>>>> origin/Salih
