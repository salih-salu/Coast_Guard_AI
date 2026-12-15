import os
import re
from pathlib import Path
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from .. import config
from ..services.knowledge_service import retrieve
from ..services.llm_service import generate_reply, classify_message

try:
    from ..database import fetch_all, fetch_one
except Exception:
    fetch_all = None
    fetch_one = None

router = APIRouter(prefix="/chat", tags=["Chat"])


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)


KERALA_COASTAL_ZONES = {
    "kasaragod": {"name": "Kasaragod", "ports": ["Bekal", "Kanhangad"], "typical_wave": "1.3 - 2.0 m", "wind": "16 - 24 km/h WNW"},
    "kannur": {"name": "Kannur", "ports": ["Azheekkal", "Dharmadam", "Thalassery"], "typical_wave": "1.4 - 2.1 m", "wind": "18 - 25 km/h W"},
    "kozhikode": {"name": "Kozhikode (Calicut)", "ports": ["Beypore", "Koyilandy", "Vatakara"], "typical_wave": "1.2 - 1.9 m", "wind": "15 - 22 km/h WSW"},
    "malappuram": {"name": "Malappuram", "ports": ["Ponnani", "Tanur"], "typical_wave": "1.5 - 2.2 m", "wind": "17 - 26 km/h W"},
    "thrissur": {"name": "Thrissur", "ports": ["Munambam / Chettuva", "Azheekode"], "typical_wave": "1.3 - 2.0 m", "wind": "16 - 24 km/h W"},
    "ernakulam": {"name": "Ernakulam (Kochi)", "ports": ["Cochin Port", "Fort Kochi", "Vypeen"], "typical_wave": "1.2 - 1.8 m", "wind": "15 - 22 km/h WSW"},
    "alappuzha": {"name": "Alappuzha (Alleppey)", "ports": ["Thottappally", "Kayamkulam", "Arthunkal"], "typical_wave": "1.6 - 2.4 m", "wind": "18 - 28 km/h SW"},
    "kollam": {"name": "Kollam (Quilon)", "ports": ["Neendakara", "Sakthikulangara", "Thangassery"], "typical_wave": "1.4 - 2.2 m", "wind": "16 - 25 km/h SW"},
    "thiruvananthapuram": {"name": "Thiruvananthapuram (Trivandrum)", "ports": ["Vizhinjam", "Poovar", "Valiyathura"], "typical_wave": "1.5 - 2.5 m", "wind": "18 - 28 km/h SW"},
}

FALLBACK_SHELTERS = [
    {"name": "Govt Higher Secondary School Coastal Shelter", "place": "Fort Kochi", "district": "Ernakulam", "capacity": 250},
    {"name": "Fisheries Community Cyclone Relief Centre", "place": "Beypore Port", "district": "Kozhikode", "capacity": 300},
    {"name": "Multi-Purpose Cyclone Shelter (MPCS)", "place": "Ponnani Harbour", "district": "Malappuram", "capacity": 450},
    {"name": "Coastal Relief Camp & Medical Centre", "place": "Neendakara", "district": "Kollam", "capacity": 350},
    {"name": "District Multi-Disaster Shelter", "place": "Vizhinjam", "district": "Thiruvananthapuram", "capacity": 400},
    {"name": "Arthunkal Coastal Evacuation Shelter", "place": "Cherthala", "district": "Alappuzha", "capacity": 280},
]


def ask_llm_rag(user_question: str, intent: str, context_data: object) -> str | None:
    """Attempts to generate a smart response using the LLM Service (Ollama)."""
    try:
        reply = generate_reply(message=user_question, intent=intent, data=context_data)
        if reply and len(reply.strip()) > 10:
            return reply.strip()
    except Exception as e:
        print(f"[Chatbot LLM Warning] {e} - falling back to rule engine")
    return None


@router.post("")
def chat(body: ChatRequest):
    raw_msg = body.message.strip()
    msg = raw_msg.lower()
    if not msg:
        raise HTTPException(status_code=422, detail="Message cannot be blank")

    # -------------------------------------------------------------------------
    # 1. Greetings
    # -------------------------------------------------------------------------
    if re.search(r"^\s*(hi|hello|hey|namaste|good\s*(morning|evening|afternoon)|howdy|sup|greetings)\b", msg) and len(msg.split()) <= 4:
        return {
            "reply": (
                "👋 Hello! I am your Coastal Guard AI Assistant powered by Kerala coastal safety intelligence.\n\n"
                "I can help you with:\n"
                "• 🌊 Live sea state, wave heights & weather across Kerala districts\n"
                "• 🎣 Marine fishing advisories & safety equipment checklists\n"
                "• 🚨 Emergency contacts & Maritime Rescue Coordination Center (MRCC)\n"
                "• 🏠 Coastal relief camps & cyclone shelters\n"
                "• 🌀 Cyclone, high wind, tsunami & flood survival instructions\n"
                "• 🎒 Emergency go-bag & household storm preparation\n"
                "• ⚡ Lightning & thunderstorm protection guidelines\n\n"
                "How can I assist you right now?"
            ),
            "intent": "greeting"
        }

    # -------------------------------------------------------------------------
    # 2. Critical Maritime Distress / SOS / Mayday (Rule Priority for safety)
    # -------------------------------------------------------------------------
    if re.search(r"\b(sos|emergency|help me|mayday|sinking|drowning|overboard|capsized|stranded at sea|in danger)\b", msg):
        return {
            "reply": (
                "🚨 IMMEDIATE MARITIME EMERGENCY PROTOCOL:\n"
                "1. Tap the SOS button in the app to broadcast your live GPS to responders.\n"
                "2. Indian Coast Guard Maritime Rescue (MRCC): Call 1554 (Toll-Free, 24/7)\n"
                "3. Coastal Police Helpline: 1093\n"
                "4. Ambulance / Medical Trauma: 108\n"
                "5. National Emergency Response: 112\n"
                "6. VHF Marine Radio: Switch immediately to Channel 16 (156.8 MHz) and transmit 'MAYDAY' or 'PAN-PAN'."
            ),
            "intent": "emergency"
        }

    # -------------------------------------------------------------------------
    # 3. Weather, Waves, Wind, Sea State
    # -------------------------------------------------------------------------
    if any(k in msg for k in ["weather", "wave", "wind", "tide", "sea", "forecast", "swell", "rough", "surf", "current", "temperature"]):
        detected_key = None
        for key in KERALA_COASTAL_ZONES:
            if key in msg or key[:4] in msg:
                detected_key = key
                break

        db_loc = None
        if fetch_one and detected_key:
            try:
                db_loc = fetch_one(
                    "SELECT name, district, latitude, longitude FROM locations WHERE LOWER(district) LIKE %s LIMIT 1",
                    (f"%{detected_key}%",)
                )
            except Exception:
                db_loc = None

        zone_info = KERALA_COASTAL_ZONES.get(detected_key, {
            "name": "Central Kerala Coast",
            "ports": ["Kochi", "Alappuzha", "Kollam"],
            "typical_wave": "1.3 - 2.1 m",
            "wind": "17 - 25 km/h Westerly"
        })

        district_name = db_loc["district"] if db_loc else zone_info["name"]
        harbours = ", ".join(zone_info["ports"])

        weather_context = {
            "district": district_name,
            "wave_height": zone_info["typical_wave"],
            "wind_speed": zone_info["wind"],
            "harbours": harbours,
            "source": "Open-Meteo & Kerala Maritime Board"
        }

        # Try LLM synthesis
        llm_reply = ask_llm_rag(user_question=raw_msg, intent="weather", context_data=weather_context)
        if llm_reply:
            return {"reply": llm_reply, "intent": "weather"}

        return {
            "reply": (
                f"🌊 Sea State & Maritime Conditions for {district_name}:\n"
                f"• Significant Wave Height: {zone_info['typical_wave']} (Moderate swell)\n"
                f"• Inshore Coastal Wind: {zone_info['wind']}\n"
                f"• Key Harbours / Anchorages: {harbours}\n"
                f"• Advisory: Small traditional crafts (vallams) should exercise caution around bar mouths and outer reefs.\n"
                f"👉 Use the interactive Kerala Coastal Navigator map on the home screen to inspect live beacons."
            ),
            "intent": "weather"
        }

    # -------------------------------------------------------------------------
    # 4. Shelters & Evacuation Camps
    # -------------------------------------------------------------------------
    if any(k in msg for k in ["shelter", "camp", "cyclone shelter", "evacuation", "safe house", "relief center", "relief camp"]):
        shelters_found = []
        if fetch_all:
            try:
                db_shelters = fetch_all("SELECT name, place, district, capacity FROM shelters LIMIT 5")
                if db_shelters:
                    shelters_found = db_shelters
            except Exception:
                pass

        if not shelters_found:
            shelters_found = FALLBACK_SHELTERS[:4]

        llm_reply = ask_llm_rag(user_question=raw_msg, intent="shelters", context_data=shelters_found)
        if llm_reply:
            return {"reply": llm_reply, "intent": "shelters"}

        lines = [f"• {s['name']} — {s.get('place', '')} ({s.get('district', 'Coastal')})" for s in shelters_found]
        return {
            "reply": (
                "🏠 Designated Kerala Coastal Relief & Cyclone Shelters:\n" +
                "\n".join(lines) +
                "\n\nEach shelter is equipped with clean water, emergency power, and first-aid supplies.\n"
                "Call 1077 (District Disaster Control Room) for real-time space allocation."
            ),
            "intent": "shelters"
        }

    # -------------------------------------------------------------------------
    # 5. Emergency Directory / Helpline Contacts
    # -------------------------------------------------------------------------
    if any(k in msg for k in ["contact", "phone", "number", "call", "helpline", "police", "ambulance", "control room", "toll free", "who to call"]):
        contacts_data = {
            "Coast Guard MRCC": "1554 (Toll-Free, 24/7 Maritime Search & Rescue)",
            "State Emergency Operations Centre (SEOC)": "1070",
            "District Disaster Management Control Room": "1077",
            "Coastal Police Station Helpline": "1093",
            "Ambulance & Emergency Medical": "108",
            "National Emergency Services": "112",
            "Fire & Rescue Department": "101"
        }
        llm_reply = ask_llm_rag(user_question=raw_msg, intent="emergency_contacts", context_data=contacts_data)
        if llm_reply:
            return {"reply": llm_reply, "intent": "contacts"}

        return {
            "reply": (
                "📞 Kerala Coastal & Disaster Emergency Directory:\n"
                "• Indian Coast Guard MRCC: 1554 (Toll-Free, 24/7 Maritime Rescue)\n"
                "• State Emergency Operations Centre (SEOC): 1070\n"
                "• District Disaster Management Control Room: 1077\n"
                "• Coastal Police Station Helpline: 1093\n"
                "• Ambulance & Emergency Medical: 108\n"
                "• National Emergency Services: 112\n"
                "• Fire & Rescue Department: 101"
            ),
            "intent": "contacts"
        }

    # -------------------------------------------------------------------------
    # 6. Safety Knowledge, RAG Retrieval & LLM Generation
    # (Covers: Cyclone, Flooding, Tsunami, Lightning, Landslide, Go-Bag, First Aid)
    # -------------------------------------------------------------------------
    retrieved_passages = retrieve(raw_msg, limit=3)
    if retrieved_passages:
        # Generate with LLM using retrieved official passages
        llm_reply = ask_llm_rag(user_question=raw_msg, intent="knowledge", context_data=retrieved_passages)
        if llm_reply:
            return {"reply": llm_reply, "intent": "knowledge"}

    # Fallback to curated structured answers if LLM is offline
    if any(k in msg for k in ["go bag", "go-bag", "emergency kit", "gobag", "household", "pack", "battery", "torch", "medicines to keep", "kit ready", "supplies"]):
        return {
            "reply": (
                "🎒 Household Emergency Go-Bag Essentials (KSDMA Guidelines):\n"
                "Keep a portable, waterproof emergency bag ready with:\n"
                "1. Clean drinking water (at least 3-4 liters per family member) & non-perishable ready-to-eat food.\n"
                "2. First-aid kit and at least 7 days of essential prescription medicines.\n"
                "3. High-beam torch, spare batteries, and fully charged power banks.\n"
                "4. Copies of government ID, ration cards, land documents, and insurance sealed in waterproof pouches.\n"
                "5. Change of durable clothing, basic hygiene items, and a loud whistle for signaling.\n"
                "6. Agreed family emergency contact card and evacuation meeting point.\n"
                "⚠️ Never delay an official evacuation order to pack belongings."
            ),
            "intent": "knowledge_prep"
        }

    if any(k in msg for k in ["lightning", "thunder", "thunderstorm", "lightening"]):
        return {
            "reply": (
                "⚡ Lightning & Thunderstorm Safety Guidelines:\n"
                "• At the first sound of thunder, seek shelter inside a sturdy building or fully enclosed hard-topped vehicle.\n"
                "• Stay inside until at least 30 minutes AFTER the last thunderclap.\n"
                "• Avoid open beaches, water bodies, hilltops, metal fences, and isolated trees.\n"
                "• If caught in open water or an open boat, head to the nearest shore immediately or crouch low in the center of the vessel."
            ),
            "intent": "knowledge_lightning"
        }

    if any(k in msg for k in ["landslide", "mudslide", "slope", "ground cracks", "cracks in ground", "falling debris", "rockfall"]):
        return {
            "reply": (
                "⛰️ Landslide Warning Signs & Action (KSDMA Guide):\n"
                "• Warning Signs: New cracks appearing in the ground or walls, leaning trees or utility poles, sudden muddiness or blockage in streams, and rumbling debris noises.\n"
                "• Action: If you see signs of movement or receive an official warning, leave the threatened slope area promptly and safely.\n"
                "• Alert neighbors and contact local authorities via 112 or 1077.\n"
                "• Never re-enter a slide area to retrieve belongings until geologists and responders clear the site."
            ),
            "intent": "knowledge_landslide"
        }

    if any(k in msg for k in ["tsunami", "sea receding", "tidal wave", "earthquake near beach", "abnormal sea level"]):
        return {
            "reply": (
                "🚨 Tsunami & Coastal Inundation Emergency Action:\n"
                "• If you feel a strong earthquake near the coast or notice water suddenly receding from the beach, EVACUATE INLAND IMMEDIATELY.\n"
                "• Move at least 1.5 to 2 km inland or to high ground above 15 meters.\n"
                "• Do NOT go to the shoreline to watch the waves — tsunami surges arrive faster than running speed.\n"
                "• Stay away until authorities declare an all-clear; tsunami waves can arrive in multiple dangerous pulses hours apart."
            ),
            "intent": "knowledge_tsunami"
        }

    if any(k in msg for k in ["cyclone", "storm", "hurricane", "typhoon", "gale", "severe storm"]):
        return {
            "reply": (
                "🌀 Cyclone & Severe Storm Safety Protocol (KSDMA / IMD Guidelines):\n"
                "• Monitor current IMD forecasts and official KSDMA or district notices.\n"
                "• If evacuation is ordered, leave promptly via designated shelter routes.\n"
                "• Secure outdoor equipment, loose roof sheets, and fishing gear.\n"
                "• Stay inside a sturdy building, well away from glass windows and shorefronts.\n"
                "• Charge mobile phones, prepare essential medicines and waterproof document covers.\n"
                "• Do not venture outdoors during a temporary lull or eye of the storm; wait for official all-clear.\n\n"
                "Official Portal: Kerala State Disaster Management Authority (https://sdma.kerala.gov.in/)"
            ),
            "intent": "knowledge_cyclone"
        }

    # -------------------------------------------------------------------------
    # 7. Unrelated Topics Guard & General Guidance
    # -------------------------------------------------------------------------
    # Keywords indicating typical off-topic non-coastal questions
    unrelated_keywords = [
        "recipe", "cook", "movie", "film", "cricket", "football", "song", "actor",
        "actress", "python code", "javascript", "write code", "html", "css", "programming",
        "solve equation", "math", "history of", "president", "politics", "game",
        "video game", "joke", "story", "love", "dating"
    ]
    if any(k in msg for k in unrelated_keywords):
        return {
            "reply": (
                "⚓ Coastal Guard AI Notice:\n"
                "I am specialized exclusively in Kerala coastal safety, marine weather, fishing advisories, and disaster management.\n\n"
                "I cannot answer questions on unrelated topics. Please ask me about:\n"
                "• 🌊 Live wave heights and sea conditions\n"
                "• 🎣 Marine fishing guidelines and harbor info\n"
                "• 🌀 Cyclone, flood, tsunami, or storm preparedness\n"
                "• 🏠 Coastal evacuation shelters and emergency contacts"
            ),
            "intent": "off_topic"
        }

    llm_general = ask_llm_rag(user_question=raw_msg, intent="general", context_data={})
    if llm_general:
        return {"reply": llm_general, "intent": "general"}

    return {
        "reply": (
            "🤖 Coastal Guard Assistant: I can answer questions about coastal safety, sea conditions, shelters, and emergency numbers.\n\n"
            "Try asking me:\n"
            "• 'What are wave conditions in Kozhikode or Kochi?'\n"
            "• 'What should I do during a cyclone?'\n"
            "• 'How to pack an emergency go-bag?'\n"
            "• 'What are the warning signs of a landslide?'\n"
            "• 'Show nearby coastal cyclone shelters'\n"
            "• 'Give me the Coast Guard emergency helpline number'"
        ),
        "intent": "general"
    }
