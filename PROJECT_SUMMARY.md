# WattWise — Complete Technical Project Summary

> **Purpose of this document**: This file is a strictly code-verified, hallucination-free technical reference of the **WattWise** project. It is structured so any AI model or engineer can use it to write an accurate **Academic Project Report** or **IEEE Research Paper** without inventing features or misstating implementation details.

---

## 1. Project Identity & Scope

- **Project Name**: WattWise — Smart Energy Monitoring, Telemetry, and Automated Cutoff System
- **Domain**: Internet of Things (IoT), Smart Home Energy Management, Embedded Systems, Full-Stack Web Application
- **Core Objective**: Measure real-time AC electrical parameters from household appliances using an **ESP32 microcontroller** and **PZEM-004T v3.0 sensor**, stream telemetry over HTTPS/REST to a **Node.js + Express + MongoDB** backend, visualize live and historical consumption in Indian Rupees (`₹/kWh`) on a **React + Tailwind CSS** web dashboard, and enforce automated hardware relay cutoff with **Fast2SMS** and **Email** notifications when configurable energy or power limits are exceeded.
- **Explicit Exclusion (No AI/ML)**: This project **does not** use Artificial Intelligence, Machine Learning, or neural prediction models. All energy integration, tariff calculations, anomaly/threshold alerts, and monthly projections are computed deterministically using mathematical formulas and rule-based thresholds.

---

## 2. System Architecture (3-Tier IoT Design)

```
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. EDGE / HARDWARE LAYER (esp32/WattWise_ESP32.ino)                     │
│  • PZEM-004T v3.0 AC Sensor ──(UART2: RX=GPIO16, TX=GPIO17)──► ESP32    │
│  • ESP32 ──(GPIO5, Active-LOW)──► Relay Module ──► AC Appliance Load    │
│  • Wi-Fi STA + WiFiClientSecure (HTTPS/REST, x-api-key authentication)   │
└───────────────┬─────────────────────────────────────────▲───────────────┘
                │ POST /ingest (every 7s)                 │ GET /ingest/status (every 3s)
                ▼                                         │ (returns powerState: ON/OFF)
┌─────────────────────────────────────────────────────────────────────────┐
│ 2. CLOUD / BACKEND LAYER (Node.js + Express 5 + MongoDB / Mongoose 9)   │
│  • JWT User Auth (bcryptjs) + Device API Key Auth (x-api-key)           │
│  • Trapezoidal Energy Integration + INR Tariff Engine                   │
│  • Threshold & Auto-Cutoff Engine (Energy kWh + Sustained Wattage W)    │
│  • Notification Engine: Fast2SMS Quick SMS API + Nodemailer SMTP        │
│  • node-cron Midnight IST Scheduler (0 0 * * *) for Daily Reset         │
└───────────────┬─────────────────────────────────────────▲───────────────┘
                │ REST JSON over HTTPS (JWT Bearer)       │
                ▼                                         │
┌─────────────────────────────────────────────────────────────────────────┐
│ 3. PRESENTATION LAYER (React 19 + Vite 5 + Tailwind CSS 3 + Chart.js 4) │
│  • Live Dashboard, Real-Time Telemetry, Historical Analytics (Day/Wk/Mo)│
│  • Device & Relay Control, Threshold Config, Alerts, Profile, Settings  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Technology Stack (Exact Versions from `package.json`)

### Hardware & Firmware
- **Microcontroller**: ESP32 (Wi-Fi 2.4 GHz STA mode)
- **Energy Metering Sensor**: PZEM-004T v3.0 (AC Voltage, Current, Active Power, Energy, Frequency, Power Factor)
- **Actuator**: Single-channel Relay Module (`RELAY_ACTIVE_LOW = true` on GPIO 5)
- **Firmware Libraries**: `ArduinoJson`, `HTTPClient`, `PZEM004Tv30`, `WiFi`, `WiFiClientSecure`

### Backend (`backend/package.json`)
- **Runtime & Framework**: Node.js, `express` `^5.2.1`
- **Database & ODM**: MongoDB, `mongoose` `^9.9.2`
- **Security & Auth**: `bcryptjs` `^3.0.3` (12 salt rounds), `jsonwebtoken` `^9.0.3`, `helmet` `^8.3.0`, `cors` `^2.8.6`, `express-rate-limit` `^8.6.2` (1000 requests / 15 min window)
- **Scheduling & Notifications**: `node-cron` `^4.6.0`, `nodemailer` `^9.0.6`, Fast2SMS REST API (`https://www.fast2sms.com/dev/bulkV2`), `dotenv` `^17.4.2`

### Frontend (`frontend/package.json`)
- **UI Framework & Build**: `react` `^19.2.5`, `react-dom` `^19.2.5`, `react-router-dom` `^7.14.2`, `vite` `^5.4.14`
- **Styling & Icons**: `tailwindcss` `^3.4.1`, Google Material Symbols Outlined
- **Data Visualization & HTTP**: `chart.js` `^4.5.1`, `react-chartjs-2` `^5.3.1`, `axios` `^1.15.2`, `jwt-decode` `^4.0.0`, `react-icons` `^5.6.0`

---

## 4. Hardware & Firmware Operation (`esp32/WattWise_ESP32.ino`)

- **Pin Mapping**:
  - `PZEM_RX_PIN`: GPIO 16 (Serial2 RX)
  - `PZEM_TX_PIN`: GPIO 17 (Serial2 TX)
  - `RELAY_PIN`: GPIO 5 (`RELAY_ACTIVE_LOW = true`, initialized OFF at boot)
- **Timing & Network Loop**:
  - Connects to 2.4 GHz Wi-Fi (`connectToWifi()`, 20s timeout) and immediately syncs relay state on startup.
  - **Relay State Polling**: Every `3000 ms` (`STATUS_INTERVAL_MS`), sends `GET /ingest/status` with header `x-api-key: <DEVICE_API_KEY>` (8000 ms timeout). Parses JSON `powerState` (`"ON"` or `"OFF"`) and drives `RELAY_PIN` accordingly.
  - **Sensor Telemetry Upload**: Every `7000 ms` (`READING_INTERVAL_MS`), reads `voltage`, `current`, `power`, `energy`, `frequency`, and `powerFactor` from `PZEM004Tv30`. Rejects non-finite or invalid readings (`voltage <= 0`, `current < 0`, `power < 0`) locally before transmission, then sends JSON payload via `POST /ingest` with `x-api-key`.

---

## 5. Database Models (MongoDB / Mongoose)

### 5.1 `User` (`backend/models/User.js`)
| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `name` | String | Required, 2–100 chars | User display name |
| `email` | String | Required, unique, lowercase, indexed | Account email & email alert recipient |
| `mobile` / `mobileNumber` | String | Normalized `+91XXXXXXXXXX` | SMS alert recipient & login identifier |
| `passwordHash` | String | `select: false` | Bcrypt hash (12 rounds) |
| `role` | String | `"user"` \| `"admin"`, default `"user"` | Role-based access (admin can configure Fast2SMS key) |
| `isActive` | Boolean | Default `true` | Account status |
| `ratePerKWh` | Number | Default `8`, `min: 0` | User-configured electricity tariff rate (`₹/kWh`) |

### 5.2 `Device` (`backend/models/Device.js`)
| Field | Type | Constraints / Default | Purpose |
| :--- | :--- | :--- | :--- |
| `deviceId` | String | Required, unique, indexed | Hardware identifier (e.g., `ESP32-01`) |
| `name`, `location` | String | Required `name` (max 100), `location` (max 200) | Appliance label & room |
| `owner` | ObjectId | Ref `User`, required, indexed | Multi-tenant ownership isolation |
| `status` | String | `"online"` \| `"offline"`, default `"offline"` | Connectivity state |
| `lastSeen` | Date | Default `null` | Timestamp of last `/ingest` or `/ingest/status` ping |
| `apiKey` | String | Unique, indexed | Auto-generated 24-byte hex (`crypto.randomBytes(24)`) |
| `powerLimit` | Number | Default `null`, `min: 0` | Daily energy limit in **kWh** (immediate auto-cutoff) |
| `powerThresholdW` | Number | Default `null`, `min: 0` | Instantaneous power limit in **Watts** (timed cutoff) |
| `autoOffMinutes` | Number | Default `null`, `min: 1` | Sustained duration (minutes) before watt-limit cutoff |
| `alertPhone` | String | Default `""` | Optional per-device SMS override number |
| `powerAlertActive` | Boolean | Default `false` | Tracks active watt-limit countdown state |
| `dailyEnergyKWh` | Number | Default `0` | Accumulated energy consumed today (kWh) |
| `dailyEnergyDate` | String | `"YYYY-MM-DD"` (IST) | Tracks current IST day for daily reset |
| `autoOffDueToLimit` | Boolean | Default `false` | Marks devices shut off by threshold for midnight restore |
| `powerState` | String | `"ON"` \| `"OFF"`, default `"ON"` | Desired relay state polled by ESP32 |
| `turnedOnAt` | Date | Default `null` | Timestamp when user last switched relay ON |
| `wifiSSID`, `wifiPassword` | String | `wifiPassword` has `select: false` | Optional Wi-Fi provisioning metadata |

### 5.3 `Reading` (`backend/models/Reading.js`)
- Fields: `deviceId` (String, indexed), `voltage` (Number, `min: 0`), `current` (Number, `min: 0`), `power` (Number, `min: 0`), `energy` (Number, default `0`), `frequency` (Number), `powerFactor` (Number), `timestamp` (Date, indexed).
- Compound Index: `{ deviceId: 1, timestamp: -1 }` for fast time-range queries.

### 5.4 `Alert` (`backend/models/Alert.js`)
- Fields: `owner` (ObjectId ref `User`), `device` (ObjectId ref `Device`), `deviceId` (String), `type` (`"warning"` | `"danger"` | `"success"` | `"info"`), `title` (max 150), `message` (max 500), `severity` (`"low"` | `"medium"` | `"high"` | `"critical"`), `isRead` (Boolean, default `false`), `createdAt` (Date).
- Compound Index: `{ owner: 1, createdAt: -1 }`.

---

## 6. Core Algorithms, Formulas & Business Logic

### 6.1 Energy Calculation (Trapezoidal Integration + Hardware Counter)
In `ingestController.js`, `readingController.js`, `dashboardController.js`, `deviceController.js`, `energyController.js`, and `energyChartController.js`:
- Between consecutive readings $(t_{i-1}, P_{i-1})$ and $(t_i, P_i)$ where $\Delta t = \frac{t_i - t_{i-1}}{3600000}\text{ hours}$ ($0 < \Delta t < 24\text{ h}$, capped at $1\text{ h}$ in historical charts):
  $$\Delta E_{\text{kWh}} = \frac{P_{i-1} + P_i}{2} \times \frac{\Delta t}{1000}$$
- Daily accumulated energy on `Device` combines trapezoidal integration with the PZEM hardware counter:
  $$E_{\text{today}} = \max(\text{dailyEnergyKWh} + \Delta E_{\text{kWh}},\ E_{\text{PZEM}})$$

### 6.2 Tariff & Cost Engine (`backend/utils/tariff.js`)
- Flat-rate Indian Rupee (`₹` / `INR`) calculation using the user's configured `ratePerKWh` (falling back to `process.env.RATE_PER_KWH` or default `8` ₹/kWh):
  $$\text{Daily Cost (₹)} = \text{round}_2(E_{\text{kWh}} \times R_{\text{kWh}})$$
  $$\text{Projected Monthly Cost (₹)} = \text{round}_2(\text{Daily Cost} \times 30)$$

### 6.3 Hardware Connectivity & Active Power Validation
To prevent stale or false power readings from appearing when a device is switched OFF or the ESP32 is disconnected (`dashboardController.js`, `deviceController.js`):
- `isOnline`: `true` only if `device.lastSeen >= now - 2 minutes`.
- `isHardwareActive`: `true` only if **all four** conditions hold:
  1. `device.powerState === "ON"`
  2. `isOnline === true`
  3. `latestReading.timestamp >= now - 2 minutes`
  4. `!device.turnedOnAt || latestReading.timestamp >= device.turnedOnAt`
- If `isHardwareActive` is `false`, live `currentPowerW` and `current` are reported as `0`.

### 6.4 Automated Protection, Relay Cutoff & Alerting (`alertService.js`, `powerThresholdService.js`)
1. **Daily Energy Limit (`powerLimit` in kWh)**:
   - Evaluated on every ingested reading (`checkEnergyLimit`).
   - Triggers when `currentEnergyKWh + 0.0005 >= powerLimit`.
   - **Action**: Immediately sets `powerState = "OFF"`, `autoOffDueToLimit = true`, saves device (ESP32 turns relay OFF on next 3s poll), logs a `critical` DB alert, and dispatches **Fast2SMS** + **HTML Email** (deduplicated once per IST day).
2. **Sustained Power Threshold (`powerThresholdW` in W)**:
   - Evaluated via `checkPowerThreshold` (`powerThresholdService.js`).
   - When `power >= powerThresholdW` while `powerState === "ON"`: activates `powerAlertActive`, creates a `critical` DB alert, sends an immediate warning SMS, and starts a `setTimeout` countdown (`autoOffMinutes`, default `5` min).
   - If power drops below `powerThresholdW` before the timer expires, the timer is cancelled and `powerAlertActive` resets.
   - If power remains $\ge$ `powerThresholdW` when the timer fires, the device is switched `OFF` (`autoOffDueToLimit = true`), and a confirmation alert + SMS are sent.
3. **High-Power Warning (`createReadingAlerts`)**:
   - $\ge 1.0\text{ kW}$ creates a `warning`/`medium` alert; $\ge 2.0\text{ kW}$ creates a `danger`/`high` alert, plus email notification (deduplicated within 15 minutes).
4. **Midnight IST Reset (`backend/server.js`)**:
   - `node-cron` job (`"0 0 * * *"`) resets `dailyEnergyKWh = 0`, `powerAlertActive = false`, updates `dailyEnergyDate`, and automatically restores `powerState = "ON"` for devices shut off due to daily limits.
5. **Notification Delivery (`backend/utils/notify.js`)**:
   - **SMS**: Fast2SMS Quick SMS (`GET https://www.fast2sms.com/dev/bulkV2`, `route=q`, 10s `AbortSignal.timeout`), validating Indian mobile numbers (`^[6-9]\d{9}$` or `+91` prefix).
   - **Email**: Nodemailer SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) with automatic fallback to Ethereal test accounts in development when SMTP credentials are absent.

### 6.5 Historical Time-Series Aggregation (`energyChartController.js`)
- Computes energy in **IST (`UTC+5:30`)** for three periods with `offset >= 0` pagination (allowing browsing previous days, weeks, and months):
  - `today`: 8 slots of 3-hour intervals (`12 am`, `3 am`, ..., `9 pm`).
  - `week`: 7 chronological daily slots.
  - `month`: 30 chronological daily slots.

---

## 7. Complete REST API Endpoints

| Route Group | Method & Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /health`, `GET /test` | Public | Server & Render health check |
| **Auth** | `POST /auth/register`, `POST /auth/login` | Public | User signup & login (email or Indian mobile + password) |
| **Hardware** | `POST /ingest` | `x-api-key` | ESP32 uploads `{ voltage, current, power, energy?, frequency?, powerFactor? }` |
| **Hardware** | `GET /ingest/status` | `x-api-key` | ESP32 polls `{ powerState, powerLimit, dailyEnergyKWh, autoOffDueToLimit }` |
| **Dashboard** | `GET /dashboard` | JWT | Aggregated energy, live kW, active/hardware-online counts, cost, device summaries |
| **Devices** | `GET /devices`, `POST /devices`, `GET/PUT/DELETE /devices/:deviceId` | JWT | CRUD for user devices & thresholds |
| **Relay** | `POST /devices/:deviceId/turn-on`, `POST /devices/:deviceId/turn-off` | JWT | Manual remote relay toggle |
| **Device Utils** | `POST /devices/:deviceId/regenerate-key`, `PUT /devices/:deviceId/wifi`, `POST /devices/:deviceId/test-sms` | JWT | Key rotation, Wi-Fi config, device SMS test |
| **Readings** | `POST /readings`, `GET /readings/:deviceId` | JWT | Manual reading submission & latest 50 readings |
| **Analytics** | `GET /energy/device/:deviceId`, `GET /energy/chart?period=&offset=`, `GET /power/chart?deviceId=` | JWT | Device energy/tariff breakdown, historical bar data, live 50-point power curve |
| **Alerts** | `GET /alerts`, `GET /alerts/recent`, `PATCH /alerts/:id/read` | JWT | Fetch latest 50/5 alerts and mark as read |
| **Settings** | `GET /settings`, `PUT /settings/profile`, `PUT /settings/tariff`, `PUT /settings/sms`, `POST /settings/test-sms` | JWT | Profile, user `ratePerKWh` tariff, admin Fast2SMS key config, test SMS |

---

## 8. Frontend Pages & Components (`frontend/src/`)

- **Routing (`App.js`)**: Public routes (`/`, `/auth`) and JWT-protected routes (`/dashboard`, `/monitoring`, `/analytics`, `/devices`, `/alerts`, `/profile`, `/settings`).
- **Pages**:
  - `LandingPage.js`: Non-AI IoT product landing page (hero with `/smart-home-hologram.jpg`, real-time telemetry/tariff/Fast2SMS features, cost impact section).
  - `AuthPage.js`: Login and Sign-Up forms supporting email or Indian mobile login.
  - `Dashboard.js`: Polls `GET /dashboard` every **4s**; displays ESP32 offline alert banner, 4-card summary bar (ESP32 Hardware Online/Offline, Active Loads, Standby Loads, Total Registered), SVG capacity gauge (20 kW scale), live cost/tariff card, Chart.js power graph, and interactive appliance cards with relay switches and threshold editor.
  - `MonitoringPage.js`: Polls `/devices` & `/readings/:deviceId` every **3s**; shows ESP32 connection status badge, live Voltage (V), Current (A), Frequency (Hz), Power Factor (PF), and per-device real-time power waveforms.
  - `AnalyticsPage.js`: Historical consumption Chart.js bar graphs for `today`, `week`, and `month` with previous/next period navigation, peak/average metrics, INR cost tooltips, and device inspection modal.
  - `Devices.js`: Device registration modal, API key display + clipboard copy (`copyDeviceApiKey.mjs`), ESP32 connection badges, real-time PZEM telemetry ribbon, streamlined `Edit Energy Threshold` modal (kWh limit + quick presets), and relay toggle.
  - `AlertsPage.js`: Filterable alert feed (`all`, `unread`, `critical`, `warning`), mark-as-read actions, and live counts.
  - `SettingsPage.js` & `ProfilePage.js`: Name/mobile editing, **Electricity Tariff Configuration** (`₹/kWh` input + presets), Dark/Light theme toggle (`ThemeContext.js`), and admin Fast2SMS gateway setup + test SMS.
- **Navigation & API Client**:
  - `Layout.js`, `Sidebar.js`, `MobileBottomNav.js`: Responsive mobile drawer + bottom nav; polls `/devices` every **5s** to display real-time `ESP32 Live` / `ESP32 Offline` status in both header and sidebar footer.
  - `services/api.js`: Axios instance with JWT interceptor and environment-aware `getBaseURL()` (routes non-localhost production domains to `https://major-mobh.onrender.com`, and localhost to `http://localhost:5000`).

---

## 9. Security, Testing & Deployment

- **Security**: Passwords hashed with `bcryptjs` (12 rounds); JWT `Bearer` tokens (`JWT_EXPIRES_IN`, default `1h`); per-device `x-api-key` authentication for `/ingest`; multi-tenant queries scoped by `owner: req.user.userId`; `helmet` headers, `cors` allowlist (localhost + `CLIENT_URL` + `/\.vercel\.app$/`), and `express-rate-limit` (1000 req / 15 min).
- **Automated Tests**:
  - **Backend (`npm test` in `backend/`)**: 13 unit tests using Node's native `node --test` runner across `deviceKeyService.test.js`, `notify.test.js`, `powerThresholdService.test.js`, and `tariff.test.js` (all 13 passing).
  - **Frontend (`npm test` in `frontend/`)**: 2 unit tests in `test/copyDeviceApiKey.test.mjs` + Vite production build (`npm run build`).
- **Deployment Topology**:
  - **Frontend**: Hosted on Vercel (`https://major-six-amber.vercel.app/`, SPA rewrites in `frontend/vercel.json`).
  - **Backend**: Hosted on Render (`https://major-mobh.onrender.com`, `/health` endpoint).
  - **Database**: MongoDB (Atlas via `MONGODB_URI`).
