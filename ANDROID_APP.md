# YSMED Android App & PWA Guide

This project now includes **both**:
1. **Native Android App (`android/`)** powered by **Capacitor** — loads your live site (`https://ysmed-company.vercel.app`) inside a native Android shell so every UI, route, RTL/LTR switch, dark/light theme, Smart Homes store, Products store, and Admin Dashboard stays 100% in sync without rebuilding the APK.
2. **Progressive Web App (PWA)** — installable directly from Chrome on Android phones, tablets, and ChromeOS via `manifest.webmanifest` + `sw.js` + offline fallback page.

## Key Mobile & Tablet Features
- **Mobile Bottom Navigation Bar** (`MobileBottomNav.tsx`) on phones (`< 768px`), full responsive navbar on tablets & desktop (`>= 768px`).
- **Safe-area & notch support** (`viewport-fit=cover`, `env(safe-area-inset-bottom)`).
- **Android hardware back button** navigates history and exits cleanly on `/`.
- **Theme-synced Android status bar** (navy `#080D16` in dark mode, light slate `#F8FAFC` in light mode).
- **Branded offline fallback** (`public/offline.html` & `capacitor-dist/offline.html`) + live network reconnect toast.
- **Custom YSMED app icons** for Android launchers (`mipmap-*` + adaptive icon) and PWA (`public/icons/*`).

## Option 1: Build Installable APK Automatically (GitHub Actions — Easiest)
No local Android Studio required:
1. Push this repository to GitHub.
2. Open the **Actions** tab → select **Build Android App (APK / AAB)**.
3. Click **Run workflow** (choose `debug` for a directly installable `.apk`, or `release-aab` for Google Play).
4. When the run finishes, download **YSMED-Android-Debug-APK** and install `app-debug.apk` on any Android phone or tablet.

## Option 2: Build Locally in Android Studio
1. Install Android Studio (includes Android SDK).
2. Run:
   ```bash
   npx cap sync android
   npx cap open android
   ```
3. In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## Option 3: Install as a PWA (No APK Required)
1. Open `https://ysmed-company.vercel.app` in Chrome on any Android phone or tablet.
2. Tap the menu (`⋮`) → **Install app** / **Add to Home screen**.

## Useful Commands
- Sync Capacitor config/assets after editing `capacitor.config.ts` or `capacitor-dist/`:
  ```bash
  npx cap sync android
  ```
- Open project in Android Studio:
  ```bash
  npx cap open android
  ```

## Publishing to Google Play Store
1. In Android Studio, select **Build → Generate Signed Bundle / APK → Android App Bundle (AAB)**.
2. Create or select your upload keystore (keep it backed up securely).
3. Update `versionCode` and `versionName` in `android/app/build.gradle` before each release.
4. Upload the signed `.aab` in Google Play Console.
