# Intelligent Healthcare

An account-based health information demo with a React frontend, Express API, MongoDB Atlas persistence, and nearby care listings from OpenStreetMap.

> **Not for medical use:** symptom matches are based on a limited, unvalidated reference dataset. They are not diagnoses or probabilities and must not guide treatment decisions. This project is not a clinically validated or regulatory-compliant medical device.

## Deploy on Render

1. Push this repository to GitHub.
2. In MongoDB Atlas, create a cluster and a dedicated database user with a strong password. Copy the cluster connection URI and URL-encode special characters in the password.
3. Configure Atlas Network Access to allow the Render service to connect. Prefer restricting access to known Render egress IPs on plans with static egress. If using a plan with dynamic egress, `0.0.0.0/0` may be required; use a least-privilege database user and never expose the URI.
4. In Render, create a **Blueprint** from this repository and accept the settings in `render.yaml`.
5. Add the Atlas connection URI as the `MONGODB_URI` secret in the Render service settings. Render generates `JWT_SECRET` from the Blueprint. Keep both values private.
6. Deploy. Wait for `/api/health` to report `healthy` and `database: connected`, then open the Render service URL and create an account.

The Blueprint builds the frontend and serves it from the Express service, so the browser uses same-origin `/api` requests. No separate frontend service or API URL is needed. The free Render service may sleep when idle; its first request can take time to wake up.

## Run locally

Requirements: Node.js 22+ and a MongoDB Atlas URI (or another MongoDB deployment).

1. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` and a random `JWT_SECRET` of at least 32 characters.
2. In one terminal run `cd backend`, `npm ci`, then `npm start`.
3. In another terminal run `cd frontend`, `npm ci`, then `npm start`.
4. Open `http://localhost:3000`. The React development proxy forwards `/api` requests to port 5000.

Do not commit `.env` files or put secrets in frontend environment variables. Any `VITE_*` value is bundled into public browser code.

## Data and privacy

- Passwords are hashed before storage. Sessions use short-lived, HTTP-only cookies.
- Symptom information and generated reference matches are stored in MongoDB under the signed-in user's account. Users can clear history from the History screen or delete their account and associated records from the account menu.
- Accounts require explicit consent before symptom information is stored. The app does not currently provide a complete privacy policy, legal review, or data export workflow, and is not certified for healthcare regulatory compliance. Do not collect real patient data until those requirements have been addressed.
- The previous demo stored consultation history in browser local storage. New consultations are stored in Atlas; existing browser-only history is not automatically migrated.

## Nearby care data

Nearby listings are queried from the public OpenStreetMap Overpass service using the user's location. Results may be incomplete or out of date; verify details directly with providers. Map data attribution is provided in the interface. Public Overpass infrastructure is rate-limited and is not a guaranteed production SLA.

## Checks

```text
cd backend
npm test
npm audit

cd ../frontend
npm run build
npm audit
```
