# AMS Mobile — IT Asset QR Scanner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Android APK that scans an IT asset QR and shows that asset's details, fetched by assetCode from the AMS API on Render.

**Architecture:** The server (HRIS repo) gets one public read-only endpoint that returns the scan-page fields for an assetCode. A new Expo app has three screens (Home → Scanner → Asset) switched by state in `App.tsx`. The app reaches data only through that endpoint.

**Tech Stack:** Server: Node 24, Express 5, Mongoose, `node:test`. App: Expo (latest SDK, `blank-typescript` template), `expo-camera` (CameraView QR scanning), `expo-linear-gradient`, `jest-expo` for unit tests, EAS Build for the APK.

**Spec:** `docs/superpowers/specs/2026-12-15-qr-scanner-app-design.md`

## Global Constraints

- Android only; the deliverable is an `.apk` (EAS `preview` profile, `buildType: "apk"`). No iOS work.
- Read-only: no login, no editing, no actions on assets.
- The app never talks to MongoDB, only `GET /api/v1/assets/code/:deviceCode`.
- API base URL comes from `EXPO_PUBLIC_API_URL` (the Render origin, no trailing `/api/v1`).
- Colors: blue `#0088FF` / `#005CFF`, green `#4EEB5A` / `#20C95A`. The header is a blue→green gradient, section labels are green, and the layout follows the server's `/asset/<code>` page.
- App icon and splash: `D:\Documents\Projects\HRIS\client\public\logo.png`.
- Home title text: `KHealth | Careview`. Button: `Scan QR`. Asset screen button: `Scan Again`.
- Messages (exact copy): `Hindi asset QR ito.` · `Hindi IT asset ito.` · `Walang asset na may code na <code>.` · `Ginigising ang server…` · `Walang internet o may problema sa server.` · `Try Again`.
- Server repo is `D:\Documents\Projects\HRIS` (git, branch `master`). Never `git push` without the user's explicit yes.

## Review Focus

1. **The camera fires the same QR many times per second.** Expected: exactly one fetch per scan, no stacked navigations. (Task 4 test: the `scanned` guard.)
2. **QR URL variants**, such as a trailing slash, a query string, `#hash`, percent-encoding, or any host or port. Expected: the code is still extracted. (Task 2 tests.)
3. **Render cold start (30–60s).** Expected: after 5s the app shows `Ginigising ang server…` and keeps waiting for up to 90s before it reports an error. (Task 3 test: the timeout value; Task 4: the waking message.)
4. **Android hardware back** on the Scanner or Asset screen. Expected: it goes to Home and does not exit the app. (Task 4 manual check.)
5. **Deleted, missing, or non-IT asset.** Expected: 404 for deleted or unknown codes, and `Hindi IT asset ito.` for other registers. (Task 1 and Task 3 tests.)

---

### Task 1: Public asset-by-code endpoint (HRIS server)

**Files:**
- Modify: `D:\Documents\Projects\HRIS\server\controllers\AssetController.js` (add `PUBLIC_ASSET_FIELDS`, `toPublicAsset`, `getAssetByCode`)
- Modify: `D:\Documents\Projects\HRIS\server\routes\AssetRoute.js` (add the route with **no** `authMiddleware`)
- Modify: `D:\Documents\Projects\HRIS\server\package.json` (`"test": "node --test"`)
- Test: `D:\Documents\Projects\HRIS\server\tests\publicAsset.test.js`

**Interfaces:**
- Produces: `GET /api/v1/assets/code/:deviceCode`
  - `200` → `{ deviceCode, name, company, assetType, assignedTo, employeeId, position, department, category, brand, model, serialNumber, specifications, status, location, purchaseDate, warrantyExpiry, notes }`. Missing fields are omitted; `assetType` defaults to `'IT'` when absent.
  - `404` → `{ error: "Asset not found" }` when there is no match or `isDeleted` is true.
- Produces: `export function toPublicAsset(asset: object): object` (pure)

- [ ] **Step 1: Write the failing test** in `tests/publicAsset.test.js` using `node:test` + `node:assert/strict`:
  - `toPublicAsset keeps only public fields`: given `{ deviceCode:'KH-LAP-001', name:'Laptop', assetType:'IT', assignedTo:'Juan', _id:'x', isDeleted:false, attachments:[{url:'/uploads/a.png'}], __v:0 }` → `deepEqual` `{ deviceCode:'KH-LAP-001', name:'Laptop', assetType:'IT', assignedTo:'Juan' }`.
  - `toPublicAsset defaults assetType to IT`: `{ deviceCode:'A-B-1' }` → `{ deviceCode:'A-B-1', assetType:'IT' }`.
  - `toPublicAsset omits empty values`: `{ deviceCode:'A-B-1', notes:'', brand:null }` → no `notes` key, no `brand` key.
- [ ] **Step 2: Run** `npm test --workspace=server` from the HRIS root. Expected: FAIL, because `toPublicAsset` is not exported.
- [ ] **Step 3: Implement** `toPublicAsset` and `getAssetByCode(req, res)` in `AssetController.js`. The handler runs `Asset.findOne({ deviceCode: req.params.deviceCode, isDeleted: { $ne: true } })`, returns 404 if there's no doc, and otherwise returns `toPublicAsset(doc.toObject())`. A thrown error gives 500 `{ error: message }`, matching `getAssetById`. Register `router.get("/code/:deviceCode", getAssetByCode);` in `AssetRoute.js`. Importing the controller in the test must not connect to Mongo; the controller module only imports the model, which is fine.
- [ ] **Step 4: Run** `npm test --workspace=server`. Expected: 3 passing.
- [ ] **Step 5: Manual check against the real DB.** Start with `npm run dev:server` (uses `server/.env`), then run `curl -s localhost:<PORT>/api/v1/assets/code/<an existing IT code>`. Expected: JSON with only the public fields. Then `curl -i .../code/NOPE-000`. Expected: `404`.
- [ ] **Step 6: Commit** in HRIS: `git add server/controllers/AssetController.js server/routes/AssetRoute.js server/package.json server/tests/publicAsset.test.js` and `git commit -m "feat: public GET /api/v1/assets/code/:deviceCode for the mobile QR scanner"`. **Do not push.** Ask the user, because the app needs this live on Render before end-to-end testing.

### Task 2: Scaffold the Expo app, theme, and QR parsing

**Files:**
- Create: the Expo project in `D:\Documents\Projects\AMS-Mobile-App`. The folder already contains `docs/`, so scaffold into a temp sibling (`npx create-expo-app@latest AMS-Mobile-App-tmp --template blank-typescript`), move everything (including `.git` and `.gitignore`) into `AMS-Mobile-App`, then delete the temp folder.
- Create: `src/theme.ts`, `src/lib/parseAssetCode.ts`
- Create: `.env` with `EXPO_PUBLIC_API_URL=<Render origin from the user>`, and `.env.example` with the key and an empty value. Add `.env` to `.gitignore`.
- Modify: `app.json`: `name: "AMS Scanner"`, `slug: "ams-scanner"`, `android.package: "ph.khealth.amsscanner"`, `icon` / `splash.image` / `android.adaptiveIcon.foregroundImage` set to `./assets/logo.png` (copied from HRIS), splash and adaptive-icon background `#FFFFFF`, and the `expo-camera` plugin with `cameraPermission: "Kailangan ang camera para ma-scan ang QR ng asset."`
- Install: `npx expo install expo-camera expo-linear-gradient` and `npx expo install jest-expo jest @types/jest -- --save-dev`. In `package.json`: `"test": "jest"`, `"jest": { "preset": "jest-expo" }`.
- Test: `src/lib/parseAssetCode.test.ts`

**Interfaces:**
- Produces: `export const colors = { blue: '#0088FF', blueDark: '#005CFF', green: '#4EEB5A', greenDark: '#20C95A', bg: '#F1F5F9', card: '#FFFFFF', text: '#0F172A', muted: '#64748B', border: '#E2E8F0' }` in `src/theme.ts`
- Produces: `export function parseAssetCode(data: string): string | null`

- [ ] **Step 1: Write the failing tests** (`it.each` → expected):
  - `'http://192.168.1.10:3001/asset/KH-LAP-001'` → `'KH-LAP-001'`
  - `'https://hris-app.onrender.com/asset/CV-MON-0012/'` → `'CV-MON-0012'`
  - `'https://x.com/asset/KH-LAP-001?ref=print#top'` → `'KH-LAP-001'`
  - `'https://x.com/asset/KH%20LAP-001'` → `'KH LAP-001'`
  - `'  KH-LAP-001  '` → `'KH-LAP-001'`
  - `'https://google.com/search?q=1'` → `null`
  - `'hello world'` → `null`
  - `''` → `null`
- [ ] **Step 2: Run** `npm test`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `parseAssetCode`. Trim the input. If it parses as a URL, take the path segment right after an `asset` segment and `decodeURIComponent` it (null if there's none). Otherwise accept plain text matching `/^[A-Za-z0-9]+(-[A-Za-z0-9]+)+$/`. Anything else → `null`.
- [ ] **Step 4: Run** `npm test`. Expected: 8 passing. Run `npx tsc --noEmit`. Expected: no errors.
- [ ] **Step 5: Commit** `chore: scaffold Expo app; feat: theme and parseAssetCode` (one commit, including `docs/`).

### Task 3: API client

**Files:**
- Create: `src/types.ts`, `src/lib/api.ts`
- Test: `src/lib/api.test.ts` (mock `global.fetch` with `jest.fn`)

**Interfaces:**
- Consumes: `EXPO_PUBLIC_API_URL`, and the Task 1 endpoint response shape.
- Produces: `export interface PublicAsset { deviceCode: string; name?: string; company?: string; assetType: string; assignedTo?: string; employeeId?: string; position?: string; department?: string; category?: string; brand?: string; model?: string; serialNumber?: string; specifications?: string; status?: string; location?: string; purchaseDate?: string; warrantyExpiry?: string; notes?: string }` in `src/types.ts`
- Produces: `export type FetchResult = { kind: 'ok'; asset: PublicAsset } | { kind: 'not-it'; asset: PublicAsset } | { kind: 'not-found' } | { kind: 'error' }`
- Produces: `export const REQUEST_TIMEOUT_MS = 90_000` and `export async function fetchAssetByCode(code: string, baseUrl?: string): Promise<FetchResult>`. `baseUrl` defaults to `process.env.EXPO_PUBLIC_API_URL`; the code is passed through `encodeURIComponent`.

- [ ] **Step 1: Write the failing tests:**
  - 200 with `assetType:'IT'` → `{ kind:'ok', asset }`, and fetch is called with `'https://api.test/api/v1/assets/code/KH-LAP-001'` (baseUrl `'https://api.test'`).
  - 200 with `assetType:'Vehicle'` → `kind:'not-it'`.
  - 404 → `{ kind:'not-found' }`.
  - 500 → `{ kind:'error' }`; fetch rejects (network) → `{ kind:'error' }`.
  - The code `'KH LAP/1'` is requested as `.../code/KH%20LAP%2F1`.
  - `REQUEST_TIMEOUT_MS === 90000`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** using `fetch` with an `AbortController` that aborts after `REQUEST_TIMEOUT_MS`; an abort maps to `{ kind:'error' }`. Strip any trailing `/` from `baseUrl`.
- [ ] **Step 4: Run** `npm test` and `npx tsc --noEmit`. Expected: all pass, no type errors.
- [ ] **Step 5: Commit** `feat: API client for asset-by-code`.

### Task 4: Screens and app flow

**Files:**
- Create: `src/screens/HomeScreen.tsx`, `src/screens/ScannerScreen.tsx`, `src/screens/AssetScreen.tsx`
- Modify: `App.tsx` (screen state + Android back handling)
- Test: `src/screens/ScannerScreen.test.tsx` (scan guard only; mock `expo-camera`)

**Interfaces:**
- Consumes: `colors`, `parseAssetCode`, `fetchAssetByCode`, `FetchResult`, `PublicAsset`.
- Produces:
  - `HomeScreen({ onScan }: { onScan: () => void })`
  - `ScannerScreen({ onCode, onBack }: { onCode: (code: string) => void; onBack: () => void })`
  - `AssetScreen({ code, onScanAgain }: { code: string; onScanAgain: () => void })`. It fetches itself, so `Try Again` can refetch.
  - `App.tsx` state: `type Screen = { name: 'home' } | { name: 'scan' } | { name: 'asset'; code: string }`

- [ ] **Step 1: Write the failing test** `ScannerScreen calls onCode once for repeated scans`. Mock `CameraView` to capture `onBarcodeScanned` and `useCameraPermissions` to return granted. Fire it 3× with `{ data: 'https://x/asset/KH-LAP-001' }`. Expect `onCode` called once with `'KH-LAP-001'`. Also: firing `{ data: 'hello world' }` shows text `Hindi asset QR ito.` and `onCode` is not called.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement the screens:**
  - **Home:** logo (`assets/logo.png`), title `KHealth | Careview`, subtitle `Asset Management System`, and a large `Scan QR` button with a blue→green `LinearGradient`.
  - **Scanner:** `CameraView` with `barcodeScannerSettings={{ barcodeTypes: ['qr'] }}`. A `useRef` guard ignores scans after the first valid one, and an invalid scan shows `Hindi asset QR ito.` for 2s, then allows scanning again. On denied permission, explain and show a button for `Linking.openSettings()`. Include a back button.
  - **Asset:** on mount, call `fetchAssetByCode(code)` and show a spinner. If the call is still pending after 5s, show `Ginigising ang server…`.
    - `ok`: render like the server's `assetViewPage` (`HRIS/server/server.js:71`), with the same rows, the same order, the same date format (`en-US`, `MMM d, yyyy`), hidden empty rows, and the org names `KHEALTH→Khealth Corporation`, `CAREVIEW→Careview Corporation`, `GLOWFIND→Glowfind`. The header is a gradient `[colors.blue, colors.green]` and the section labels are `colors.greenDark`.
    - `not-it`: show `Hindi IT asset ito.`
    - `not-found`: show `Walang asset na may code na <code>.`
    - `error`: show `Walang internet o may problema sa server.` with `Try Again`.
    - Every state has `Scan Again`.
  - **App:** handle `BackHandler` `hardwareBackPress`. On scan or asset, go to home and return `true`; on home, return `false`.
- [ ] **Step 4: Run** `npm test` and `npx tsc --noEmit`. Expected: all pass.
- [ ] **Step 5: Manual check on a phone with Expo Go** (`npx expo start`, scan the dev QR).
  - Scan a printed or on-screen asset QR, and the details appear.
  - Scan a random QR, and you get `Hindi asset QR ito.`
  - The back button goes to Home.
  - Airplane mode gives the error and `Try Again`.

  This needs Task 1 live on Render, or `EXPO_PUBLIC_API_URL` pointed at the local server's LAN IP.
- [ ] **Step 6: Commit** `feat: home, scanner, and asset screens`.

### Task 5: APK build

**Files:**
- Create: `eas.json` with `build.preview = { "android": { "buildType": "apk" }, "env": { "EXPO_PUBLIC_API_URL": "<Render origin>" } }`

- [ ] **Step 1: The user signs in:** `npx eas-cli login` (their own Expo account; Claude never types credentials). Then `npx eas-cli init` links the project.
- [ ] **Step 2: Build** `npx eas-cli build -p android --profile preview`. Expected: the build finishes with an `.apk` download URL.
- [ ] **Step 3: Verify** by installing the APK on an Android phone and repeating the Task 4 Step 5 checks against Render.
- [ ] **Step 4: Commit** `chore: EAS preview profile for APK builds`. Add a short `README.md` covering how to run (`npx expo start`), test (`npm test`), and build (the Step 2 command).
