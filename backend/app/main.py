from contextlib import asynccontextmanager

<<<<<<< HEAD
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from . import database
from .routers import admin, alerts, assignments, chat, contacts, incidents, location, messages, precaution, shelters, sos, users, volunteers, weather
=======
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import database
from .routers import admin, alerts, assignments, contacts, incidents, location, messages, precaution, shelters, sos, users, volunteers, weather
>>>>>>> origin/Salih


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        database.open_pool()  # connect to Supabase database when server starts
        print("Connected to Supabase PostgreSQL successfully.")
    except Exception as e:
        print(f"Database connection error: {e}")
    yield
    try:
        database.close_pool()
    except Exception:
        pass


app = FastAPI(title="Coastal Kerala Disaster Management API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # fine while developing; restrict before deploying
    allow_methods=["*"],
    allow_headers=["*"],
)


<<<<<<< HEAD
@app.middleware("http")
async def attach_user_from_headers(request: Request, call_next):
    uid = request.headers.get("X-User-Id")
    role = request.headers.get("X-User-Role")
    if uid and role:
        try:
            request.state.user = {"user_id": int(uid), "role": role.strip().lower()}
        except ValueError:
            pass
    return await call_next(request)


=======
>>>>>>> origin/Salih
@app.get("/health", tags=["System"])
def health():
    try:
        database.fetch_one("SELECT 1")
        return {"status": "ok", "database": "connected to Supabase"}
    except Exception as e:
        return {"status": "error", "database": str(e)}


# plug each feature's router into the app
app.include_router(location.router)
app.include_router(alerts.router)
app.include_router(contacts.router)
app.include_router(precaution.router)
app.include_router(weather.router)
<<<<<<< HEAD
app.include_router(chat.router)
=======
>>>>>>> origin/Salih
app.include_router(sos.router)
app.include_router(incidents.router)
app.include_router(messages.router)
app.include_router(shelters.router)
app.include_router(admin.router)
app.include_router(users.router)
app.include_router(volunteers.router)
app.include_router(assignments.router)
