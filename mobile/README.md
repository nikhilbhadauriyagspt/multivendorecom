# Gourmet Hub Mobile Application Client (React Native + Expo)

Gourmet Hub Mobile Application, built using React Native and Expo. It integrates with the Next.js web server via custom API endpoints, providing a seamless mobile ordering experience.

## Features Included
1. **User Authentication:** Sign In and Sign Up screens with OTP Verification support.
2. **Catalog Browsing:** Browse products by categories, search items, and view active listings.
3. **Cart Management:** Add products, select quantities, and review live price calculations.
4. **Checkout & Geocoding:** Auto-fill City & Locality by Pincode with loading indicators, select from saved addresses, and choose COD or Online payment.
5. **Order History:** View real-time order status logs (PENDING, PAID, SHIPPED, DELIVERED, CANCELLED).

---

## Getting Started

### Prerequisites
1. Make sure you have **Node.js** installed on your system.
2. Install the **Expo Go** application on your physical Android or iOS device from the Google Play Store or Apple App Store.

### 1. API Configuration (Crucial Step)
Before running the app on a physical phone, the app needs to know where your Next.js server is running.
1. Find your computer's local IP address on your local Wi-Fi network (e.g., `192.168.1.15`).
2. Open the file `mobile/src/api.ts` and update the `BASE_URL`:
   ```typescript
   export const BASE_URL = "http://192.168.1.15:3000"; // Replace with your actual local IP
   ```
3. Make sure your Next.js web server is running on your computer:
   ```bash
   npm run dev
   ```

### 2. Run the App
Navigate to the `mobile` directory in your terminal and start Expo:
```bash
cd mobile
npm run start
```

### 3. Scan & Run on Phone
* **Android:** Open the **Expo Go** app and click **"Scan QR Code"** to scan the QR code printed in your computer terminal.
* **iOS:** Open your system Camera app and scan the QR code to open it via Expo Go.

The app will download the bundle from your computer and run natively on your phone!
