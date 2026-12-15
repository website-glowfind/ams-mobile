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

The API URL for builds and updates comes from the `EXPO_PUBLIC_API_URL` variable in the EAS **preview** environment (expo.dev → project → Environment variables). `.env` is only for local development and is not uploaded. If the API moves, change the variable there:

```bash
npx eas-cli env:update --environment preview --variable-name EXPO_PUBLIC_API_URL --value https://new-url
```

1. Sign in to the Expo account (first time on a computer):

   ```bash
   npx eas-cli login
   ```

2. Build:

   ```bash
   npm run build:apk
   ```

When the build finishes, download the `.apk` from the build page (⋮ → Download) and keep a copy: EAS deletes it after 14 days on the free plan. Installing it may need "Install unknown apps".

## Ship changes without a new APK (EAS Update)

Phones running an APK built with EAS Update download new JavaScript on launch and apply it on the next launch.

```bash
npm run update -- --message "What changed"
```

Updates cover JavaScript and assets only: screens, text, styling, logic. Build and hand out a new APK instead when you:

- add or upgrade a native package (`npx expo install ...`) or upgrade the Expo SDK,
- change native settings in `app.json` (permissions, icon, splash, package name, plugins),
- change `version` in `app.json`. The runtime version follows `version`, so updates only reach builds with the same `version`.
