from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse
from pydantic import BaseModel
from math import radians, cos, sin, asin, sqrt
import json
import os

app = FastAPI()

ALLOWED_RADIUS_METERS = 100.0
CONFIG_FILE = "office_config.json"

# --- CONFIG STORAGE LOGIC ---
def get_office_location():
    """Reads the saved office coordinates from a JSON file."""
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, "r") as f:
            return json.load(f)
    return {"lat": None, "lng": None}

def save_office_location(lat: float, lng: float):
    """Saves the office coordinates to a JSON file."""
    with open(CONFIG_FILE, "w") as f:
        json.dump({"lat": lat, "lng": lng}, f)

# --- MODELS ---
class ClockInRequest(BaseModel):
    user_id: str
    user_lat: float
    user_lng: float

class SetLocationRequest(BaseModel):
    admin_token: str
    office_lat: float
    office_lng: float

# --- MATH LOGIC ---
def get_distance_meters(lat1, lon1, lat2, lon2):
    R = 6371000.0
    d_lat = radians(lat2 - lat1)
    d_lon = radians(lon2 - lon1)
    a = (sin(d_lat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(d_lon / 2) ** 2)
    c = 2 * asin(sqrt(a))
    return R * c

# --- ROUTES ---

# 1. Serve the Employee Clock-In Page
@app.get("/", response_class=HTMLResponse)
async def serve_frontend():
    with open("index.html", "r") as f:
        return f.read()

# 2. Serve the Admin Setup Page
@app.get("/admin", response_class=HTMLResponse)
async def serve_admin():
    with open("admin.html", "r") as f:
        return f.read()

# 3. API to Save the Office Location (Admin Only)
@app.post("/api/set-office")
def set_office(data: SetLocationRequest):
    # In a real app, you MUST verify the admin_token here!
    if data.admin_token != "super-secret-admin-key":
        raise HTTPException(status_code=401, detail="Unauthorized.")
        
    save_office_location(data.office_lat, data.office_lng)
    return {"message": f"Office locked at Lat: {data.office_lat}, Lng: {data.office_lng}"}

# 4. API to Clock In (Employees)
@app.post("/api/clock-in")
def clock_in(data: ClockInRequest):
    office = get_office_location()
    
    if office["lat"] is None or office["lng"] is None:
        raise HTTPException(status_code=500, detail="System Error: Office location has not been set up yet.")

    distance = get_distance_meters(office["lat"], office["lng"], data.user_lat, data.user_lng)
    
    if distance > ALLOWED_RADIUS_METERS:
        raise HTTPException(
            status_code=403, 
            detail=f"Clock-in Denied. You are {round(distance - ALLOWED_RADIUS_METERS)} metres outside the boundary."
        )
        
    return {
        "status": "Success",
        "message": "Clock-in successful!",
        "distance_from_desk_meters": round(distance, 2)
    }