<<<<<<< HEAD
from typing import Optional
import httpx
from fastapi import APIRouter, HTTPException, Query

from ..database import fetch_all, fetch_one
from ..services import weather_service
from ..services import risk_prediction_service
=======
import httpx
from fastapi import APIRouter, HTTPException

from ..database import fetch_all, fetch_one
from ..services import weather_service
>>>>>>> origin/Salih

router = APIRouter(prefix="/weather", tags=["Weather"])


@router.get("")
def current_weather(location_id: int):
    location = fetch_one(
        "SELECT location_id, name, district, latitude, longitude FROM locations WHERE location_id = %s",
        (location_id,),
    )
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")

    try:
        weather = weather_service.get_weather(location)
    except (httpx.HTTPError, KeyError, ValueError):
        raise HTTPException(
            status_code=503,
            detail="Weather service is unavailable and no saved weather exists for this place yet",
        )

    return {
        "location": location["name"],
        "district": location["district"],
        "weather": weather,
        "attribution": "Weather data by Open-Meteo.com. Wave data from DWD via Open-Meteo.",
    }


<<<<<<< HEAD
@router.get("/risk-prediction")
def live_risk_prediction(
    lat: Optional[float] = Query(None, description="Latitude"),
    lon: Optional[float] = Query(None, description="Longitude"),
    place: Optional[str] = Query(None, description="Town or place name"),
):
    """
    Returns real-time AI weather risk prediction (Low, Moderate, High, Severe)
    using GradientBoosting & SHAP explainability on live Open-Meteo & Marine streams.
    """
    target_lat = lat if lat is not None else 9.96
    target_lon = lon if lon is not None else 76.21
    target_place = place or "Kochi"

    prediction = risk_prediction_service.get_live_risk_for_coords(
        lat=target_lat,
        lon=target_lon,
        place_name=target_place
    )
    return prediction


@router.get("/risk-alerts-all")
def all_coastal_risk_alerts(force: bool = False):
    """Returns AI weather risk evaluation across all 8 Kerala coastal stations."""
    alerts = risk_prediction_service.get_all_town_alerts(force_refresh=force)
    return {"alerts": alerts}


=======
>>>>>>> origin/Salih
@router.get("/history")
def weather_history(location_id: int):
    location = fetch_one(
        "SELECT location_id, name FROM locations WHERE location_id = %s",
        (location_id,),
    )
    if not location:
        raise HTTPException(status_code=404, detail="Location not found")

    readings = fetch_all(
        """SELECT * FROM weather_readings
           WHERE location_id = %s
           ORDER BY recorded_at""",
        (location_id,),
    )

    return {"location": location["name"], "readings": readings}
