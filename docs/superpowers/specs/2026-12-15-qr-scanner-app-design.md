# AMS Mobile — IT Asset QR Scanner (Design)

Date: 2026-12-15 · Status: draft, awaiting approval

## Intent
Right now, scanning an asset QR with the phone camera opens `/asset/<assetCode>`
in the browser. The user wants a dedicated Android app for KHealth | Careview: open
it, tap **Scan QR**, scan an IT asset's QR, and see that asset's details. The app
should look like the existing scan page but use the logo's blue and green colors.

## Goals
- An Android app (APK, installed directly without the Play Store) with three screens:
  1. **Home**: logo, "KHealth | Careview", and a big **Scan QR** button.
  2. **Scanner**: camera view that reads QR codes only.
  3. **Asset**: same content as the `/asset/<assetCode>` page (header with code and
     name, then the **Assignment** and **Asset Information** sections), restyled in
     the logo colors. Has a **Scan Again** button.
- Data comes from the AMS API on Render, never from MongoDB directly.

## Non-goals
- iPhone (needs a $99/yr Apple account; iPhone users keep using the camera-to-web page).
- Login, editing, or actions on assets. The app is read-only.
- Non-IT registers (Furniture, Vehicle, etc.), offline mode, Play Store listing.

## Approaches considered
- **Expo (React Native + TypeScript)**: chosen. A real installable app, same
  language and React style as the web app, built-in QR scanning, free APK builds.
- Flutter: a good result too, but it uses Dart, which shares nothing with the project.
- A scan page inside the web app: cheapest, but it isn't an app, which is what was asked.

## Design

### Server (HRIS repo) — one new public endpoint
`GET /api/v1/assets/code/:deviceCode` (no login, like the current scan page)
- Returns only the fields the scan page already shows: deviceCode, name, company,
  assetType, assignedTo, employeeId, position, department, category, brand, model,
  serialNumber, specifications, status, location, purchaseDate, warrantyExpiry, notes.
- 404 if the code doesn't exist or the asset is deleted (`isDeleted`).
- `assetType` is included so the app can reject non-IT assets.

### QR parsing (app)
- If the scan is a URL, take the segment after `/asset/` (works whatever host the QR
  points to). If it's plain text that looks like a code, use it as-is.
- Anything else shows "Hindi asset QR ito." and keeps scanning.
- A non-IT asset shows "Hindi IT asset ito."

### States the app handles
- Camera permission denied: explain, with a button to open Settings.
- Loading: spinner. If it takes long, show "Ginigising ang server…" (a Render free
  instance can take time to wake up).
- No internet / server error: message plus **Try Again**.
- Not found: "Walang asset na may code na <code>."

### Look
- Colors: blue `#0088FF` / `#005CFF`, green `#4EEB5A` / `#20C95A`. The header is a
  blue→green gradient; section labels are green; the rest follows the scan page layout.
- App icon and splash: `logo.png` from the web app.

### Config & build
- API base URL in `EXPO_PUBLIC_API_URL` (the Render URL), so no code change is needed if it moves.
- EAS Build `preview` profile producing an `.apk`. It needs a free Expo account,
  which the user signs in to; Claude does not create it.

## Builder's calls (Claude's, open to correction)
- Expo SDK version, navigation library, and file layout.
- Wording of messages (Taglish, short).
- Hiding deleted assets in the new endpoint. (The current `/asset/` page still shows
  them; it is left unchanged.)
