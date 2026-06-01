const ALLOWED_RADIUS_METERS = 100;
const ADMIN_TOKEN = "super-secret-admin-key";
const OFFICE_STORAGE_KEY = "office_location";
let localOffice = null;

const pages = {
  "/": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Office Attendance Portal</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; text-align: center; padding-top: 50px; background: #f4f6f9; }
    .card { background: white; padding: 30px; border-radius: 12px; display: inline-block; box-shadow: 0 4px 12px rgba(0,0,0,0.1); max-width: 400px; width: 90%; }
    button { background: #0070f3; color: white; border: none; padding: 12px 24px; font-size: 16px; border-radius: 7px; cursor: pointer; font-weight: bold; width: 100%; margin-top: 15px; }
    button:hover { background: #0051cb; }
    .alert { margin-top: 20px; padding: 12px; border-radius: 6px; font-weight: 500; display: none; }
    .success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
    .error { background: #fef2f2; color: #991b1b; border: 1px solid #fca5a5; }
  </style>
</head>
<body>

<div class="card">
    <h2>Office Clock-In</h2>
    <p>You must be within 100 metres of the office to mark your attendance.</p>
    <button onclick="attemptClockIn()">Clock In Now</button>
    <div id="statusBox" class="alert"></div>
</div>

<script>
    async function attemptClockIn() {
        const statusBox = document.getElementById("statusBox");
        statusBox.style.display = "none";

        if (!navigator.geolocation) {
            showStatus("Your browser does not support location tracking.", false);
            return;
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            try {
                const response = await fetch("/api/clock-in", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_id: "EMP_101",
                        user_lat: position.coords.latitude,
                        user_lng: position.coords.longitude
                    })
                });

                const data = await response.json();

                if (response.ok) {
                    showStatus("Success: " + data.message + " (" + data.distance_from_desk_meters + "m away)", true);
                } else {
                    showStatus("Error: " + (data.detail || "Verification failed."), false);
                }
            } catch (err) {
                showStatus("Error: System connection error. Try again.", false);
            }
        }, (error) => {
            showStatus("Error: Location Access Denied: " + error.message + ". Please enable GPS permissions.", false);
        }, { enableHighAccuracy: true, timeout: 6000 });
    }

    function showStatus(msg, isSuccess) {
        const statusBox = document.getElementById("statusBox");
        statusBox.className = isSuccess ? "alert success" : "alert error";
        statusBox.innerText = msg;
        statusBox.style.display = "block";
    }
</script>

</body>
</html>`,

  "/admin": `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin: Setup Office Geofence</title>
  <style>
    body { font-family: -apple-system, sans-serif; text-align: center; padding-top: 50px; background: #2c3e50; color: white; }
    .card { background: #34495e; padding: 30px; border-radius: 12px; display: inline-block; max-width: 400px; width: 90%; }
    button { background: #e74c3c; color: white; border: none; padding: 12px 24px; font-size: 16px; border-radius: 7px; cursor: pointer; font-weight: bold; width: 100%; margin-top: 15px; }
    button:hover { background: #c0392b; }
    .alert { margin-top: 20px; padding: 12px; border-radius: 6px; font-weight: 500; display: none; }
    .success { background: #ecfdf5; color: #065f46; }
    .error { background: #fef2f2; color: #991b1b; }
  </style>
</head>
<body>

<div class="card">
    <h2>Admin Setup</h2>
    <p>Stand in the center of the office and click below to lock the official GPS coordinates.</p>
    <button onclick="setOfficeLocation()">Lock Current Location as Office</button>
    <div id="statusBox" class="alert"></div>
</div>

<script>
    async function setOfficeLocation() {
        const statusBox = document.getElementById("statusBox");
        statusBox.style.display = "none";

        if (!navigator.geolocation) {
            showStatus("Browser does not support location tracking.", false);
            return;
        }

        navigator.geolocation.getCurrentPosition(async (position) => {
            try {
                const response = await fetch("/api/set-office", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        admin_token: "super-secret-admin-key",
                        office_lat: position.coords.latitude,
                        office_lng: position.coords.longitude
                    })
                });

                const data = await response.json();

                if (response.ok) {
                    showStatus("Success: " + data.message, true);
                } else {
                    showStatus("Error: " + (data.detail || "Setup failed."), false);
                }
            } catch (err) {
                showStatus("Error: System connection error.", false);
            }
        }, (error) => {
            showStatus("Error: Location Error: " + error.message, false);
        }, { enableHighAccuracy: true, timeout: 6000 });
    }

    function showStatus(msg, isSuccess) {
        const statusBox = document.getElementById("statusBox");
        statusBox.className = isSuccess ? "alert success" : "alert error";
        statusBox.innerText = msg;
        statusBox.style.display = "block";
    }
</script>

</body>
</html>`
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json;charset=UTF-8" }
  });
}

async function getOfficeLocation(env) {
  if (env.OFFICE_LOCATIONS && typeof env.OFFICE_LOCATIONS.get === "function") {
    const value = await env.OFFICE_LOCATIONS.get(OFFICE_STORAGE_KEY);
    if (!value) return null;
    try {
      return JSON.parse(value);
    } catch (err) {
      return null;
    }
  }

  return localOffice;
}

async function saveOfficeLocation(env, lat, lng) {
  const payload = { lat, lng };

  if (env.OFFICE_LOCATIONS && typeof env.OFFICE_LOCATIONS.put === "function") {
    await env.OFFICE_LOCATIONS.put(OFFICE_STORAGE_KEY, JSON.stringify(payload));
  } else {
    localOffice = payload;
  }
}

function getDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000.0;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.asin(Math.sqrt(a));
  return R * c;
}

function toRadians(value) {
  return (value * Math.PI) / 180;
}

async function handleApiSetOffice(request, env) {
  const data = await request.json().catch(() => null);
  if (!data || data.admin_token !== ADMIN_TOKEN) {
    return jsonResponse({ detail: "Unauthorized." }, 401);
  }

  const lat = Number(data.office_lat);
  const lng = Number(data.office_lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return jsonResponse({ detail: "Invalid coordinates." }, 400);
  }

  await saveOfficeLocation(env, lat, lng);
  return jsonResponse({ message: `Office locked at Lat: ${lat}, Lng: ${lng}` });
}

async function handleApiClockIn(request, env) {
  const data = await request.json().catch(() => null);
  if (!data) {
    return jsonResponse({ detail: "Invalid request." }, 400);
  }

  const userLat = Number(data.user_lat);
  const userLng = Number(data.user_lng);
  if (!Number.isFinite(userLat) || !Number.isFinite(userLng)) {
    return jsonResponse({ detail: "Invalid user location." }, 400);
  }

  const office = await getOfficeLocation(env);
  if (!office || office.lat == null || office.lng == null) {
    return jsonResponse({ detail: "System Error: Office location has not been set up yet." }, 500);
  }

  const distance = getDistanceMeters(office.lat, office.lng, userLat, userLng);
  if (distance > ALLOWED_RADIUS_METERS) {
    return jsonResponse({ detail: `Clock-in Denied. You are ${Math.round(distance - ALLOWED_RADIUS_METERS)} metres outside the boundary.` }, 403);
  }

  return jsonResponse({ status: "Success", message: "Clock-in successful!", distance_from_desk_meters: Math.round(distance * 100) / 100 });
}

async function handleRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (request.method === "GET") {
    if (path === "/" || path === "/admin") {
      return new Response(pages[path], {
        headers: { "Content-Type": "text/html;charset=UTF-8" }
      });
    }
    return new Response("Not found", { status: 404 });
  }

  if (request.method === "POST") {
    if (path === "/api/set-office") {
      return handleApiSetOffice(request, env);
    }
    if (path === "/api/clock-in") {
      return handleApiClockIn(request, env);
    }
  }

  return new Response("Method not allowed", { status: 405 });
}

export default {
  async fetch(request, env) {
    return handleRequest(request, env);
  }
};
