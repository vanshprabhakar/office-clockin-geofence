# GeoIP Office Clock-In

This project is a simple office attendance system built with FastAPI and browser geolocation.
It lets an admin lock the office location once, and then employees can only clock in when their device is inside a 100 metre radius of that saved office location.

## What this project does

- `main.py` runs a FastAPI server.
- `admin.html` is the admin page used to save the office GPS coordinates.
- `index.html` is the employee page used to attempt clock-in.
- `office_config.json` stores the saved office coordinates once the admin sets them.

## How it works (in plain language)

1. The admin opens `/admin` in a browser and clicks the button to save the current location.
2. The app stores the office latitude and longitude in `office_config.json`.
3. When an employee opens `/`, the browser asks for location permission.
4. The employee's device sends its current latitude and longitude to the backend.
5. The backend calculates the real-world distance between the employee location and the saved office location.
6. If the employee is within 100 metres, clock-in succeeds. If not, the app denies clock-in.

## Why this is accurate

This app uses the Haversine formula to measure the straight-line distance between two GPS points on Earth.
That means the distance check is mathematically correct for the two coordinates provided.

In everyday terms:

- Good GPS or browser location data is usually accurate to within a few metres.
- The app allows a 100 metre radius, which is a comfortable enough buffer for an office area.
- If the device reports a bad location (weak GPS signal, no permissions, or poor network), the result may be less reliable.

So the system itself is accurate for distance math, but the real user accuracy depends on the device/browser location provider.

## How to run it

1. Activate the Python environment.
2. Install dependencies if not already installed.
3. Start the server with:

```bash
uvicorn main:app --reload
```

4. Open the admin setup page at `http://127.0.0.1:8000/admin` and lock the office location.
5. Open the employee page at `http://127.0.0.1:8000/` to test clock-in.

## Notes and warnings

- The current admin token is hard-coded as `super-secret-admin-key` in `main.py`.
- This is fine for a demo, but for a production app you should replace it with proper authentication.
- The app stores the saved office location in `office_config.json`, so the file should be writable by the server.

## Support

If you need help, please contact: `YOUR_GITHUB_EMAIL_HERE`

> Replace the support email above with your GitHub email address.
