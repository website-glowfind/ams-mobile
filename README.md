# AMS Scanner (KHealth | Careview)

An Android app that scans an IT asset's QR code and shows the asset's details. It reads data from the AMS API (`GET /api/v1/assets/code/:deviceCode`) and never connects to the database directly.

## Setup

```bash
npm install
```

Put the API's Render origin (without `/api/v1`) in `.env`:

```
EXPO_PUBLIC_API_URL=https://careview-ims.onrender.com
```

## Run on a phone (Expo Go)

```bash
npx expo start
```

Install **Expo Go** from the Play Store, then scan the QR code the command shows.

## Tests

```bash
npm test
npx tsc --noEmit
npx expo lint
```

## Build the APK

1. `eas.json` already sets `build.preview.env.EXPO_PUBLIC_API_URL`; change it there if the API moves. `.env` is not uploaded to the build server.
2. Sign in to your own Expo account and link the project (first time only):

   ```bash
   npx eas-cli login
   npx eas-cli init
   ```

3. Build:

   ```bash
   npx eas-cli build -p android --profile preview
   ```

When the build finishes, EAS gives you a link to the `.apk`. Open it on the Android phone and install it. You may need to allow "Install unknown apps".
