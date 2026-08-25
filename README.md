# Field Sales CRM (S-BIT)

[![React](https://img.shields.io/badge/Frontend-React-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![Express](https://img.shields.io/badge/Backend-Express.js-000000?style=flat-square&logo=express)](https://expressjs.com/)
[![Leaflet](https://img.shields.io/badge/Map-Leaflet-B9E639?style=flat-square&logo=leaflet)](https://leafletjs.com/)
[![WhatsApp](https://img.shields.io/badge/Notifications-WhatsApp%20Web-25D366?style=flat-square&logo=whatsapp)](https://github.com/pedroslopez/whatsapp-web.js)
[![ERP Integration](https://img.shields.io/badge/ERP-Microsoft%20Dynamics%20NAV-0078D4?style=flat-square)](https://dynamics.microsoft.com/)

An enterprise-grade Field Sales Customer Relationship Management (CRM) platform designed for route planning, real-time GPS visit tracking, direct WhatsApp notifications, and deep ERP integration.

<p align="center">
  <img src="screenshots/home.png" width="90%" alt="Field Sales CRM Dashboard" />
</p>

---

## 💼 Business Value & Real-World Impact

Managing a mobile field sales force requires high transparency, accurate target measurement, and real-time syncing of customer orders. **S-BIT** solves these core enterprise issues by:
* **Verifiable Field Visits**: Sales representatives check-in at customer locations with audited GPS tracking (using Leaflet maps), reducing fake check-ins.
* **Seamless ERP Integration**: Automatically syncs customer Master Data, pricing, stocks, and targets directly from Microsoft Dynamics NAV ERP via NTLM-authenticated SOAP XML services.
* **Instant Order Confirmations**: Instantly sends order templates, confirmation receipts, and targets directly to customers/reps using WhatsApp.
* **Dynamic Auditing Forms**: Custom form builder allows admins to modify required visit questions (e.g., photo uploads, stock counts) dynamically without redeploying code.

---

## 🛠️ Tech Stack & Architecture

```mermaid
graph TD
    Client[Leaflet + React Client] <-->|REST APIs & HTTPS| Node[Express API Gateway]
    Node <-->|Mongoose| DB[(MongoDB Database)]
    Node <-->|HTTP-NTLM SOAP| ERP[(Microsoft Dynamics NAV)]
    Node -->|WA-Web.js| WA[WhatsApp Web Client]
    Node -->|Nodemailer| Mail[SMTP Server]
```

### Backend
* **Express.js (Node.js)**: REST controllers and proxy middleware.
* **Mongoose**: Schemas for agenda tasks, check-ins, targets, and workflow definitions.
* **WhatsApp-Web.js**: Headless Chromium instance executing WhatsApp automation.
* **HTTP-NTLM & XML2JS**: Secure connection to Microsoft Dynamics NAV SOAP endpoints.
* **Sharp & Canvas**: Server-side image optimization and custom QR code rendering.

### Frontend
* **React & Vite**: Single Page Application (SPA).
* **Leaflet & React-Leaflet**: Interactive map rendering for sales reps' check-ins.
* **Ant Design (Antd)**: Layout grids, forms, and validation.
* **Zustand**: Clean state management.
* **Recharts**: Target charts and sales analytical reports.

---

## 🚀 Key Architectural Features

### 1. GPS Geolocation Auditing
Since modern browsers block Geolocation APIs on insecure origins, S-BIT's development configuration is served over **HTTPS** locally with pre-configured SSL certificates (`.pem` keys). Sales visits capture GPS coordinates, plotting check-in logs onto an interactive Leaflet map to guarantee sales presence.

### 2. Dynamics NAV ERP Synchronization (`cronSchedule`)
Hourly cron jobs query ERP endpoints using SOAP requests wrapped in NTLM authorization headers. This synchronizes:
* **Customers**: Master customer registers, shipping points, and credit limits.
* **Individual Targets**: Sales representative monthly metrics and achievements.
* **External Sales Orders**: Pushes field-generated sales orders back to the ERP queue.

### 3. Automated WhatsApp Dispatcher
When a sales visit finishes or a Sales Order is released, the backend automatically serializes the event details, formats a WhatsApp template message, and sends it directly to the designated customer contact using `whatsapp-web.js`.

---

## ⚙️ Local Development Setup

### HTTPS Certificate Preparation
To test GPS/location capabilities locally, Vite requires secure development servers.
Ensure your certificate keys (`192.168.169.12-key.pem` and `192.168.169.12.pem`) are configured or adjust `vite.config.js` to point to your local development SSL keys.

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Copy the environment file template and configure it:
   ```bash
   cp .env.example .env
   ```
3. Install dependencies:
   ```bash
   pnpm install
   ```
4. Start development:
   ```bash
   pnpm run dev
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Start the secure Vite development server:
   ```bash
   pnpm run dev
   ```
