# BankNotifier - Project Implementation Summary

## 1. Project Objective
Create a **Point-to-Point (P2P) Payment Automation System** that intercepts mobile banking notifications on an Android device and forwards them to a server for processing.

## 2. Technical Architecture
The system consists of two main components communicating over the local Wi-Fi network.

### A. Android Application (Client)
- **Language:** Kotlin
- **Target SDK:** Android 15 (API 35)
- **Core Technology:** `NotificationListenerService`
- **Network Stack:** Retrofit + OkHttp + Gson
- **Key Permissions:**
  - `BIND_NOTIFICATION_LISTENER_SERVICE` (Core interception)
  - `POST_NOTIFICATIONS` (Android 13+ requirement)
  - `INTERNET` (Data transmission)

### B. Node.js Backend (Server)
- **Framework:** Express.js
- **Port:** 3000
- **Function:** Listens for POST requests at `/webhook/p2p-payment` and logs the transaction details.

---

## 3. Key Components Implemented

### `NotificationService.kt`
- Extends the Android system's notification listener.
- **"Dumb" Forwarding:** Validates the concept by capturing `android.title` and `android.text` from *all* applications (Debug Mode) to ensure no regex mismatches occur during testing.
- **Interception Logic:** Bypasses aggressive battery optimizations by running as a foreground-eligible service.

### `MainActivity.kt` & UI
- **Status Indicator:** Visual feedback (Green/Red) indicating if the app has "Notification Access" at the OS level.
- **Settings Redirect:** A native button that deep-links directly to `Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS`, solving the UX challenge of finding this deep menu on Android 15.
- **Network Tester:** A manual button to verify connectivity between the phone and the Node.js server without waiting for a real notification.

### `AndroidManifest.xml`
- Configured `usesCleartextTraffic="true"` to allow HTTP (non-HTTPS) communication for local development (`http://192.168.0.233:3000`).
- Registered the Service with the required `permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"`.

---

## 4. How to Run

### Node.js Server
```bash
cd "D:\personal project\BankNotifierServer"
npm start
# Output: Server running on port 3000
```

### Android App
1.  **Install** via Android Studio.
2.  **Grant Access:** Click the "Grant Notification Access" button and enable the toggle.
3.  **Verify:** Status text should turn GREEN.
4.  **Test:** Send a WhatsApp message or Bank notification. It will appear immediately in the Node.js terminal.

## 5. Future Production Steps
- **Security:** Implement HTTPS and remove `usesCleartextTraffic`.
- **Filtering:** Uncomment the package filter line in `NotificationService.kt` to listen *only* to the specific bank app.
- **Parsing:** Re-enable the Regex logic to extract cleanly formatted `Amount` and `Sender` fields.
- **Deployment:** Move the Node.js server to a cloud provider (AWS/Heroku) and update `RetrofitClient.kt` with the public URL.

## 6. Troubleshooting

### Issue: Notifications stop sending when USB is unplugged
If the app works perfectly while connected to Android Studio via USB but stops sending data when unplugged, it is likely due to **Android Battery Optimizations** or a stalled background service state.

**Solution:**
1.  **Uninstall the application** completely from the phone.
2.  **Reinstall** the application.
3.  **Grant Permissions** again when prompted.
4.  Ensure you have disabled battery optimizations for the app in Android Settings if the issue persists (Settings > Apps > [AppName] > Battery > Unrestricted).
