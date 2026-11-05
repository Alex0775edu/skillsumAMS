# SkillSum Attendance Management System — Installation & Setup Guide

**Company:** SkillSum Innovations &bull; [https://skillsum.in](https://skillsum.in)  
**Product Version:** 2.4.0 &bull; **Tagline:** Innovate. Build. Grow.

---

This guide provides instructions for deploying, installing, and running the SkillSum Attendance Management System across local development, static hosting, and as a Progressive Web Application (PWA).

---

## 1. System Architecture & Prerequisites

The application is engineered as a zero-build client-side Progressive Web Application (PWA) backed by Google Firebase:
- **Client Frontend**: Vanilla HTML5, CSS3, modern ECMAScript (ES6+), Font Awesome 6.
- **Backend / Database**: Google Firebase Authentication & Realtime Database.
- **Node.js Environment (Optional / For Testing & CI)**: Node.js 18.x or later.

---

## 2. Local Development Setup

### Step 1: Clone the Repository
```bash
git clone https://github.com/Alex0775edu/Attendance-System.git
cd Attendance-System
```

### Step 2: Serve Locally
Because PWAs, web workers, and ES modules require HTTP/HTTPS origin security (not `file://`), run a local web server:

**Option A: Python 3**
```bash
python -m http.server 8080
```

**Option B: Node.js `npx serve`**
```bash
npx serve . -p 8080
```

**Option C: VS Code Live Server**
- Open the project directory in VS Code.
- Right click `index.html` or `Login.html` &rarr; click **"Open with Live Server"**.

### Step 3: Access in Browser
Open `http://localhost:8080/Login.html` or `http://localhost:8080/` in Google Chrome, Microsoft Edge, Mozilla Firefox, or Safari.

---

## 3. Running Automated Tests

Run the comprehensive unit, integration, responsive layout, and security test suite:

```bash
# Run all tests
npm test

# Run syntax linting
npm run lint:js

# Run live Firebase real network test (optional, requires network)
node tests/integration/live-firebase-e2e.test.js
```

---

## 4. Connecting Your Own Firebase Project

The system ships configured for the SkillSum production/demo instance. To connect your own Firebase project:

1. Create a new Firebase project at [https://console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication**:
   - Enable **Email/Password**.
   - Enable **Google** (add project support email and Web client ID).
   - In **Settings** &rarr; **Authorized domains**, add your domain(s) and `localhost`.
3. Enable **Realtime Database**:
   - Create a database in your preferred region.
   - In the **Rules** tab, paste the rules from `database/firebase.rules.json`.
4. Copy your web app's Firebase credentials from Project Settings.
5. Update `js/firebase-config.js`:
   ```javascript
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
     databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
     projectId: "YOUR_PROJECT_ID",
     storageBucket: "YOUR_PROJECT_ID.appspot.com",
     messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
     appId: "YOUR_APP_ID"
   };
   ```

---

## 5. PWA Installation (Desktop & Mobile)

The application includes a Web App Manifest (`manifest.json`) and Service Worker (`sw.js`).

### On Desktop (Chrome / Edge / Brave):
1. Navigate to the application URL via HTTPS (or `localhost`).
2. Look for the **"Install SkillSum Attendance"** icon in the browser address bar.
3. Click **Install**. The application will launch in its own standalone window with taskbar integration.

### On Android (Chrome):
1. Open the URL in Google Chrome.
2. Tap the browser menu (&vellip;) &rarr; **"Add to Home Screen"** or tap the prompt banner.
3. Confirm installation. The app icon will appear on your home screen.

### On iOS (Safari):
1. Open the URL in Safari.
2. Tap the **Share** button (&squarf;&uarr;).
3. Scroll down and tap **"Add to Home Screen"**.

---

## 6. Production Hosting

Deploy to any static hosting provider:

### Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy --only hosting
```

### GitHub Pages
1. Push branch `main` to GitHub.
2. Go to **Settings** &rarr; **Pages** &rarr; Select `main` branch / `root`.
3. Click **Save**.

### Vercel / Netlify / Cloudflare Pages
- Connect repository &rarr; Build command: *leave empty* &rarr; Publish directory: `.` &rarr; Deploy.

