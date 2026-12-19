# REEMA GYM — Android APK & Deployment Guide

## 1. Local Installation

```bash
npm install
npm run dev
```

Build the production web bundle:

```bash
npm run build
```

## 2. Convert to Installable Android APK with Capacitor

Prerequisites: **Node.js 20+**, **Android Studio**, **Android SDK (API 34+)**, and **JDK 17**.

```bash
# Install Capacitor core, CLI, and Android platform
npm install @capacitor/core @capacitor/cli @capacitor/android
npm install @capacitor/status-bar @capacitor/splash-screen @capacitor/app

# Add Android project using the included capacitor.config.ts
npx cap add android

# Build web assets and sync into Android project
npm run build
npx cap sync android

# Open in Android Studio
npx cap open android
```

### App Icon & Splash Screen

Generated brand assets are ready at:
- `src/assets/images/reema_gym_logo.jpg` (App Icon)
- `src/assets/images/reema_gym_splash.jpg` (Splash Screen backdrop)

Copy or generate mipmap densities in Android Studio (**Image Asset Studio**) or using `@capacitor/assets`:

```bash
npx @capacitor/assets generate --android
```

### Build Debug / Release APK

In Android Studio:
1. Go to **Build → Build Bundle(s) / APK(s) → Build APK(s)** for a debug APK.
2. For production release, go to **Build → Generate Signed Bundle / APK**, choose **APK**, create/select your keystore, and sign the release build.

### Android Back Button & Status Bar

- The app uses the browser History API inside `GymContext` so pressing the Android back button steps back across visited screens cleanly.
- Status bar color is configured to `#0B0B0D` in `index.html`, `capacitor.config.ts`, and `public/manifest.json`.

## 3. Data Persistence & Optional Firebase Migration

Because Firebase setup was declined during initial scaffolding, the running application persists all data locally via **`localStorage`** with full JSON **Backup & Restore** inside **Settings**.

When you are ready to connect your own Firebase project:
1. Create a Firebase project at https://console.firebase.google.com
2. Enable **Authentication** (Email/Password or Google), **Cloud Firestore**, and **Firebase Storage**.
3. Use the included reference files:
   - `firebase-blueprint.json` — collection schema blueprint (`users`, `members`, `membershipPlans`, `memberships`, `attendance`, `payments`, `expenses`, `staff`, `notifications`, `gymSettings`)
   - `firestore.rules` — reference role-based Firestore security rules
4. Replace the local repository methods in `src/services/storage.ts` with Firebase SDK calls and deploy `firestore.rules`.

## 4. WhatsApp Business API & Payment Gateways

- **Payments**: The app records manual ledger entries (`Cash`, `UPI`, `Card`, `Bank Transfer`). Do not treat digital transfers as settled until verified with your bank/UPI statement or an authorized payment gateway webhook (e.g., Razorpay).
- **WhatsApp Reminders**: Draft reminder messages are prepared inside **Notifications** without falsely marking them as sent. Wire a secure server-side proxy calling the Meta WhatsApp Business Cloud API to enable automated dispatch.
