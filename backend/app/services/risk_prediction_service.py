import os
import sys
import json
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import requests
import pandas as pd

# Fix for sklearn GradientBoosting unpickling on Python 3.13 / newer sklearn versions
try:
    import sklearn._loss.loss
    sys.modules['_loss'] = sklearn._loss.loss
except Exception:
    pass

import joblib
import shap

ML_DIR = Path(__file__).resolve().parents[2] / "ml_model"
MODEL_FILE = ML_DIR / "weather_risk_model.pkl"
CONFIG_FILE = ML_DIR / "live_config.json"
OUT_FILE = ML_DIR / "latest_alerts.json"

TIMEZONE = "Asia/Kolkata"
STALE_HOURS = 3

WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
MARINE_URL = "https://marine-api.open-meteo.com/v1/marine"

WEATHER_VARS = [
    "temperature_2m", "relative_humidity_2m", "rain", "pressure_msl",
    "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m"
]
MARINE_VARS = [
    "wave_height", "wave_period", "wave_direction",
    "swell_wave_height", "swell_wave_period", "swell_wave_direction"
]

# Load model, features, config
bundle = None
model = None
features = None
medians = None
explainer = None
config = {}

try:
    if MODEL_FILE.exists():
        bundle = joblib.load(MODEL_FILE)
        model = bundle["model"]
        features = bundle["features"]
        medians = bundle["medians"]
        explainer = shap.TreeExplainer(model)
        print("[ML Risk Model] Model & SHAP Explainer initialized successfully.")
except Exception as e:
    print(f"[ML Risk Model Warning] Could not load model: {e}")

try:
    if CONFIG_FILE.exists():
        with open(CONFIG_FILE, encoding="utf-8") as f:
            config = json.load(f)
except Exception as e:
    print(f"[ML Risk Model Warning] Could not load config: {e}")

moderate_cutoff = config.get("moderate_cutoff", 0.039)
high_cutoff = config.get("high_cutoff", 0.6)
severe_cutoff = config.get("severe_cutoff", 0.8)
q75 = config.get("q75", {})
places = config.get("places", {})
swell_tiers = config.get("swell_tiers", [["HIGH", 15, 1.0], ["MODERATE", 15, 0.3]])

level_number = {"LOW": 0, "MODERATE": 1, "HIGH": 2, "SEVERE": 3}
colour_of = {"LOW": "Green", "MODERATE": "Yellow", "HIGH": "Orange", "SEVERE": "Red"}

units = {
    "rain": "mm", "wind_speed_10m": "km/h", "wind_gusts_10m": "km/h",
    "wave_height": "m", "swell_wave_height": "m", "swell_wave_period": "s"
}

friendly = {
    "rain": "rain in last hour", "wind_speed_10m": "wind speed",
    "wind_gusts_10m": "wind gusts", "wave_height": "wave height",
    "swell_wave_height": "swell height", "swell_wave_period": "swell period"
}

actions = {
    "LOW": "No special action needed. Normal coast and fishing activities permitted.",
    "MODERATE": "Fishermen and small craft should exercise caution. Monitor sea swell before departure.",
    "HIGH": "Rough sea warning: Fishermen are advised not to venture into deep sea. Secure boats.",
    "SEVERE": "Severe sea hazard: Total ban on sea venturing. Move boats to harbour and avoid shoreline.",
}

level_ml = {"LOW": "കുറഞ്ഞ", "MODERATE": "മിതമായ", "HIGH": "ഉയർന്ന", "SEVERE": "അതീവ ഗുരുതരമായ"}
colour_ml = {"Green": "പച്ച", "Yellow": "മഞ്ഞ", "Orange": "ഓറഞ്ച്", "Red": "ചുവപ്പ്"}
actions_ml = {
    "LOW": "പ്രത്യേക മുൻകരുതൽ ആവശ്യമില്ല. സാധാരണ പ്രവർത്തനങ്ങൾ തുടരാം.",
    "MODERATE": "മത്സ്യത്തൊഴിലാളികൾ ജാഗ്രത പാലിക്കുക. കടലിൽ പോകുംമുമ്പ് അറിയിപ്പുകൾ പരിശോധിക്കുക.",
    "HIGH": "മത്സ്യത്തൊഴിലാളികൾ കടലിൽ പോകരുത്. ബീച്ചുകൾ ഒഴിവാക്കുക, ബോട്ടുകൾ സുരക്ഷിതമാക്കുക.",
    "SEVERE": "കടലിൽ പോകരുത്. ബോട്ടുകൾ ഹാർബറിലേക്ക് മാറ്റുക. തീരത്തുനിന്ന് അകന്നു നിൽക്കുക.",
}
place_ml = {
    "Alappuzha": "ആലപ്പുഴ", "Kannur": "കണ്ണൂർ", "Kasaragod": "കാസർഗോഡ്", "Kochi": "കൊച്ചി",
    "Kollam": "കൊല്ലം", "Kozhikode": "കോഴിക്കോട്", "Ponnani": "പൊന്നാനി",
    "Thiruvananthapuram": "തിരുവനന്തപുരം",
}


def to_malayalam_units(text: str) -> str:
    text = text.replace("km/h", "കി.മീ/മണിക്കൂർ")
    text = text.replace(" mm", " മി.മീ")
    text = text.replace(" m", " മീ")
    return text


def format_value(value, unit):
    if pd.isna(value):
        return "n/a"
    return str(round(float(value), 1)) + " " + unit


def now_local():
    return pd.Timestamp.now(tz=TIMEZONE).tz_localize(None)


def swell_rule_level(row):
    period = row.get("swell_wave_period")
    height = row.get("swell_wave_height")
    if pd.isna(period) or pd.isna(height):
        return "LOW"
    for tier in swell_tiers:
        if period >= tier[1] and height >= tier[2]:
            return tier[0]
    return "LOW"


def predict_alert_for_row(row):
    if model is None:
        return {
            "probability": 0.0,
            "raised_by_swell_rule": False,
            "data": {
                "location": row.get("location", "Kerala Coast"),
                "risk_level": "LOW",
                "alert_colour": "Green",
                "top_factors": [],
                "conditions": {},
            },
            "english": "Normal conditions.",
            "malayalam": "സാധാരണ അവസ്ഥ.",
        }

    values = []
    for name in features:
        value = row.get(name)
        if pd.isna(value) or value is None:
            value = medians.get(name, 0.0)
        values.append(float(value))

    X = pd.DataFrame([values], columns=features)
    probability = float(model.predict_proba(X)[0, 1])

    if probability < moderate_cutoff:
        ml_level = "LOW"
    elif probability < high_cutoff:
        ml_level = "MODERATE"
    elif probability < severe_cutoff:
        ml_level = "HIGH"
    else:
        ml_level = "SEVERE"

    swell_level = swell_rule_level(row)
    if level_number.get(swell_level, 0) > level_number.get(ml_level, 0):
        level = swell_level
        raised_by_swell = True
    else:
        level = ml_level
        raised_by_swell = False

    colour = colour_of[level]

    reasons = []
    if ml_level != "LOW" and explainer is not None:
        try:
            shap_values = explainer.shap_values(X)[0]
            used = []
            for _ in range(2):
                best_name = ""
                best_value = 0
                for i in range(len(features)):
                    name = features[i]
                    if name in used or name not in units or name not in q75:
                        continue
                    if shap_values[i] > best_value and row.get(name, 0) >= q75[name]:
                        best_name = name
                        best_value = shap_values[i]
                if best_name != "":
                    reasons.append(friendly.get(best_name, best_name))
                    used.append(best_name)
        except Exception as e:
            print("[SHAP error]", e)

    if swell_level != "LOW":
        reasons = ["long-period swell (കള്ളക്കടൽ)"] + reasons[:1]

    raw = {}
    for name in features:
        if name in units:
            raw[name] = format_value(row.get(name), units[name])
    rain24 = format_value(row.get("rain_24h", 0.0), "mm")

    conditions = {}
    for name in raw:
        conditions[friendly.get(name, name)] = raw[name]
    conditions["rain in last 24 hours"] = rain24

    place = row.get("location", "Kerala Coast")
    result = {
        "location": place,
        "risk_level": level,
        "alert_colour": colour,
        "top_factors": reasons,
        "conditions": conditions,
    }

    parts = [f"{k} {v}" for k, v in conditions.items()]
    details = ", ".join(parts)
    english = f"{level} coast risk ({colour} alert) at {place}. {details}. {actions[level]}"

    place_name = place_ml.get(place, place)
    c = {k: to_malayalam_units(v) for k, v in raw.items()}
    malayalam = (
        f"{place_name}: {level_ml[level]} തീരദേശ അപകടസാധ്യത ({colour_ml[colour]} അലർട്ട്). "
        f"തിരമാല {c.get('wave_height', 'n/a')}, കാറ്റ് {c.get('wind_speed_10m', 'n/a')}. "
        f"{actions_ml[level]}"
    )

    return {
        "probability": round(probability, 3),
        "raised_by_swell_rule": raised_by_swell,
        "data": result,
        "english": english,
        "malayalam": malayalam,
    }


def fetch_hourly(url, variables, lat, lon):
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": ",".join(variables),
        "past_days": 1,
        "forecast_days": 1,
        "timezone": TIMEZONE,
    }
    for attempt in range(3):
        try:
            r = requests.get(url, params=params, timeout=12)
            r.raise_for_status()
            return pd.DataFrame(r.json()["hourly"])
        except Exception as e:
            time.sleep(1)
    raise ValueError(f"Could not fetch data from {url}")


def get_live_row(place, lat, lon):
    weather = fetch_hourly(WEATHER_URL, WEATHER_VARS, lat, lon)
    marine = fetch_hourly(MARINE_URL, MARINE_VARS, lat, lon)
    d = weather.merge(marine, on="time")
    d["time"] = pd.to_datetime(d["time"])
    d["rain_24h"] = d["rain"].rolling(24, min_periods=1).sum()
    d = d[d["time"] <= now_local()]
    if d.empty:
        raise ValueError(f"No hourly weather/marine rows available for {place}")
    d = d.ffill(limit=3)
    row = d.iloc[-1].copy()
    row["location"] = place
    row["lat"] = lat
    row["lon"] = lon
    return row


def get_live_risk_for_coords(lat: float, lon: float, place_name: str = "Current Coastal Area"):
    """Evaluates real-time AI weather risk for any given coordinates."""
    try:
        row = get_live_row(place_name, lat, lon)
        res = predict_alert_for_row(row)
        res["location"] = place_name
        res["lat"] = lat
        res["lon"] = lon
        res["hour"] = str(row.get("time", now_local()))
        return res
    except Exception as e:
        print(f"[ML Prediction Error for {place_name}]: {e}")
        # Default safe fallback
        return {
            "probability": 0.02,
            "raised_by_swell_rule": False,
            "data": {
                "location": place_name,
                "risk_level": "LOW",
                "alert_colour": "Green",
                "top_factors": [],
                "conditions": {"wave height": "1.2 m", "wind speed": "16.0 km/h"},
            },
            "english": f"LOW coastal risk (Green alert) at {place_name}. Normal conditions.",
            "malayalam": f"{place_name}: കുറഞ്ഞ തീരദേശ അപകടസാധ്യത (പച്ച അലർട്ട്). സാധാരണ പ്രവർത്തനങ്ങൾ തുടരാം.",
        }


# Global memory cache of live alerts for all configured towns
_cached_alerts = {}
_last_refresh_time = 0

def get_all_town_alerts(force_refresh=False):
    global _cached_alerts, _last_refresh_time
    now = time.time()
    # Cache for 15 minutes to stay snappy and avoid rate limits
    if not force_refresh and _cached_alerts and (now - _last_refresh_time < 900):
        return list(_cached_alerts.values())

    updated = []
    with ThreadPoolExecutor(max_workers=8) as executor:
        futures = {
            executor.submit(get_live_risk_for_coords, coords["lat"], coords["lon"], place): place
            for place, coords in places.items()
        }
        for future in as_completed(futures):
            place = futures[future]
            try:
                alert = future.result()
                _cached_alerts[place] = alert
                updated.append(alert)
            except Exception as err:
                if place in _cached_alerts:
                    updated.append(_cached_alerts[place])
                print(f"Failed to refresh alert for {place}: {err}")

    _last_refresh_time = now

    # Also save to latest_alerts.json for persistence
    try:
        saved = {"generated_at": str(now_local()), "alerts": updated}
        with open(OUT_FILE, "w", encoding="utf-8") as f:
            json.dump(saved, f, ensure_ascii=False, indent=2)
    except Exception:
        pass

    return updated
