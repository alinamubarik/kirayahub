# 🏠 KirayaHub — Property Rental Management App

A full-featured React Native (Expo) mobile app for managing rental properties,
tenants, rent collection, utility bills, expenses, calendar reminders and reports.

---

## 📁 Project Structure

```
KirayaHub/
├── App.js                          ← Entry point
├── app.json                        ← Expo config
├── eas.json                        ← APK build config
├── package.json
├── assets/                         ← App icons & splash
└── src/
    ├── database/
    │   └── db.js                   ← SQLite (all tables + seed data)
    ├── navigation/
    │   └── AppNavigator.js         ← Bottom tabs + stack navigators
    ├── screens/
    │   ├── DashboardScreen.js      ← Overview + chart + events
    │   ├── PropertiesScreen.js     ← List, add, edit, delete
    │   ├── PropertyDetailScreen.js ← Full property view
    │   ├── TenantsScreen.js        ← Tenant management
    │   ├── RentScreen.js           ← Rent collection & history
    │   ├── BillsScreen.js          ← Electricity & gas bills
    │   ├── CalendarScreen.js       ← Calendar + reminders
    │   ├── ExpensesScreen.js       ← Maintenance expenses
    │   └── ReportsScreen.js        ← Reports + PDF export
    ├── components/
    │   └── index.js                ← Reusable UI components
    └── utils/
        └── theme.js                ← Colors, formatters
```

---

## ✅ Features

| Feature | Details |
|---|---|
| 🏠 Properties | Add/Edit/Delete, property types, image upload, status |
| 👤 Tenants | CNIC, phone, emergency contact, deposit, contract dates |
| 💰 Rent | Month-by-month tracking, Paid/Unpaid/Partial, payment method |
| ⚡ Bills | Electricity (with units) + Gas per property per month |
| 🔧 Expenses | Maintenance categories, per-property or global |
| 📅 Calendar | Visual calendar, event dots, reminders by type |
| 📊 Reports | Bar charts, income vs expense, pending summary |
| 📄 PDF Export | Full report PDF via expo-print, shareable |
| 🗄️ Database | Local SQLite — works offline, no internet needed |

---

## 🚀 How to Run (Development)

### Step 1 — Install Node.js
Download from https://nodejs.org (LTS version)

### Step 2 — Install Expo CLI
```bash
npm install -g expo-cli
```

### Step 3 — Install dependencies
```bash
cd KirayaHub
npm install
```

### Step 4 — Start the app
```bash
npx expo start
```

### Step 5 — Run on your phone
1. Install **Expo Go** from Play Store on your Android phone
2. Scan the QR code shown in terminal
3. App will load instantly with demo data ✅

---

## 📦 Build APK for Client (Free)

### Step 1 — Create Expo account
Go to https://expo.dev → Sign up (free)

### Step 2 — Install EAS CLI
```bash
npm install -g eas-cli
```

### Step 3 — Log in
```bash
eas login
```

### Step 4 — Link your project
```bash
eas init
```
> This will update the `projectId` in `app.json` automatically.

### Step 5 — Build the APK
```bash
eas build -p android --profile preview
```

- Build runs in the **cloud** (no Android Studio needed)
- Takes about 5–10 minutes
- You get a **download link** for the `.apk` file
- Share that link directly with your client — they install it on Android

### Step 6 — Download & Share
- Go to https://expo.dev/accounts/[your-username]/projects/kirayahub/builds
- Download the `.apk`
- Send to client via WhatsApp, email, or Drive ✅

---

## 🔧 Customization Before Building APK

Edit `app.json` to personalize:
```json
{
  "expo": {
    "name": "KirayaHub",           ← App name shown on phone
    "version": "1.0.0",
    "android": {
      "package": "com.kirayahub.app",   ← Unique package name
      "versionCode": 1
    }
  }
}
```

---

## 🎨 Theme Color

All green colors are controlled in `src/utils/theme.js`:
```js
primary: '#1a7a4a',   // ← change this to rebrand
```

---

## 📱 Screens Overview

| Screen | Tab Icon | Description |
|---|---|---|
| Dashboard | Grid | Stats, chart, upcoming events |
| Properties | Building | All properties, add/edit/delete |
| Tenants | People | Tenant profiles with full info |
| Rent | Cash | Per-property rent tracking |
| Bills | Flash | Electricity + Gas per month |
| Calendar | Calendar | Visual calendar with reminders |
| Reports | Bar chart | Income/expense + PDF export |

---

## 🗄️ Database Tables

- `properties` — property details, type, status
- `tenants` — CNIC, phone, emergency, deposit, contract
- `rent_payments` — monthly rent, status, payment method
- `electricity_bills` — units, amount, due date, status
- `gas_bills` — amount, due date, status
- `expenses` — maintenance categories, per property
- `events` — calendar reminders with type & property link
- `documents` — document metadata (extensible)

Demo data is auto-seeded on first launch.

---

## ⚠️ Troubleshooting

| Issue | Fix |
|---|---|
| `npm install` fails | Delete `node_modules` and run again |
| Expo Go can't connect | Make sure phone & PC are on same WiFi |
| Metro bundler error | Run `npx expo start --clear` |
| APK build fails | Run `eas diagnostics` to check |

---

*Built with React Native + Expo + SQLite*
*Designed for Pakistani landlords — Rs currency, local date formats*
