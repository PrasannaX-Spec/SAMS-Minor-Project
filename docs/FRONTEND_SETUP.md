# SGIMS Frontend Applications Setup Guide

**Author:** Naaz (Engine 3 – Interface & Access)  
**System:** Security Agency Management System (SGIMS)  
**Version:** 1.0  
**Scope:** React.js Web Portal (Admin & Client) and React Native Mobile App (Guard)

---

## 1. System Prerequisites

Before starting the frontend applications, ensure you have installed:
- **Node.js:** v18.0.0 or higher (v20+ recommended)
- **Package Manager:** `npm` (v9+) or `yarn`
- **Git**
- **Mobile Development (Optional for Mobile):**
  - **Expo Go** app installed on your physical Android/iOS phone (from Google Play Store / Apple App Store)
  - OR **Android Studio** with configured Android Virtual Device (AVD)
  - OR **Xcode** (macOS only) for iOS Simulator

---

## 2. Web Application (React.js — Admin & Client)

The Web portal provides dual-role interfaces:
1. **Admin Portal:** Workforce management, client accounts, sites, duty scheduling, system-controlled attendance audit, emergency alerts, incidents, and requests.
2. **Client Portal:** Monitored facility overview, assigned guard roster, shift schedules, emergency distress logs, and incident tracking (read-only, strictly scoped to client's sites).

### Installation & Run Steps

1. Navigate to the `web/` directory:
   ```bash
   cd web
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   *Windows Command Prompt:*
   ```cmd
   copy .env.example .env
   ```
   *Windows PowerShell:*
   ```powershell
   Copy-Item .env.example .env
   ```

   **Environment Variable Settings:**
   ```env
   REACT_APP_API_BASE_URL=http://localhost:8000/api/v1
   REACT_APP_APP_NAME=Security Agency Management System
   ```

4. Start Development Server:
   ```bash
   npm start
   ```
   The web application will open automatically at [http://localhost:3000](http://localhost:3000).

5. Production Build:
   ```bash
   npm run build
   ```
   Optimized static assets will be output to `web/build/`.

---

## 3. Mobile Application (React Native — Guard)

The Guard application provides security officers in the field with:
- System-controlled GPS attendance check-in and check-out (validated against per-site geofence radius)
- One unified Emergency Alert distress button
- Assigned duty shifts & client site details
- Field incident reporting and equipment request submission
- Administrative dispatch directives and push notifications

### Installation & Run Steps

1. Navigate to the `mobile/` directory:
   ```bash
   cd mobile
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   *Windows PowerShell:*
   ```powershell
   Copy-Item .env.example .env
   ```

   **Environment Variable Settings:**
   - **For Android Emulator:**
     ```env
     API_BASE_URL=http://10.0.2.2:8000/api/v1
     ```
     *(10.0.2.2 is the default alias for the host machine loopback in Android emulator)*
   - **For Physical Phone (via Expo Go):**
     ```env
     API_BASE_URL=http://<YOUR_COMPUTER_LAN_IP>:8000/api/v1
     ```
     *(e.g., `http://192.168.1.100:8000/api/v1`)*
   - **For iOS Simulator:**
     ```env
     API_BASE_URL=http://localhost:8000/api/v1
     ```

4. Start the Application:
   ```bash
   npm start
   ```
   - Press `a` in the terminal to launch in an open Android Emulator.
   - Press `i` to launch in iOS Simulator (macOS only).
   - Scan the terminal QR code with your phone camera or the **Expo Go** app to test live on your phone.

---

## 4. Default Port Allocations

| Component | Default Port / URL | Description |
|---|---|---|
| Django REST API | `http://localhost:8000/api/v1` | Common backend API |
| React Web Portal | `http://localhost:3000` | Admin & Client Portal |
| React Native Metro | `http://localhost:8081` | Metro Bundler for Mobile |

---

## 5. Security & Isolation Rules

- **Zero Hardcoded Credentials:** All credentials and API base URLs are dynamically sourced from environment configuration.
- **Client Data Isolation:** Client accounts are strictly scoped to their own sites. Backend authorization enforces this boundary.
- **Attendance Immutability:** No UI or client-side form allows manual creation, editing, or deletion of attendance.
- **One Emergency Alert:** Single unified Emergency Alert pipeline used across web and mobile.
