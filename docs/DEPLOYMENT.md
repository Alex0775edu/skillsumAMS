# SkillSum Attendance Management System — Production Deployment Guide

**SkillSum Innovations**  
*Website: https://skillsum.in | Tagline: Innovate. Build. Grow.*

---

## 1. Prerequisites

- Web server or CDN hosting platform (Firebase Hosting, Vercel, Netlify, Cloudflare Pages, or GitHub Pages).
- Firebase project with Realtime Database and Authentication enabled.
- Custom domain (e.g., `attendance.skillsum.in`) with SSL/TLS certificate.

---

## 2. Deployment Instructions

### A. Firebase Hosting
1. Install tools:
   ```bash
   npm install -g firebase-tools
   ```
2. Authenticate:
   ```bash
   firebase login
   ```
3. Initialize hosting in the root directory:
   ```bash
   firebase init hosting
   ```
   - Public directory: `.`
   - Single-page application: `No`
4. Deploy:
   ```bash
   firebase deploy --only hosting
   ```

### B. Vercel
1. Install CLI: `npm i -g vercel`
2. Run `vercel --prod` and follow the prompts.

### C. Netlify
1. Connect your GitHub repository to Netlify.
2. Build command: *leave empty*
3. Publish directory: `.`

### D. GitHub Pages
1. Push the repository to GitHub on branch `main`.
2. Go to **Settings** → **Pages**.
3. Source: Deploy from a branch (`main` / root).
4. Save.

---

## 3. Post-Deployment Verification

1. Navigate to your production URL via HTTPS.
2. Verify browser console is free of errors (HTTP 200 on all assets).
3. Test Google Sign-in and Email authentication.
4. Verify PWA installation banner appears.
5. Disconnect internet to confirm offline mode functions cleanly.

