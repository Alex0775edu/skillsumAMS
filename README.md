# SkillSum Attendance Management System

**Official Production Software by SkillSum Innovations**  
*Innovate. Build. Grow. — Building Mastery & Success.*  
Website: [https://skillsum.in](https://skillsum.in) | Instagram: [@skillsum.inn](https://instagram.com/skillsum.inn) | YouTube: [@skillsum-in](https://youtube.com/@skillsum-in)

---

## 🚀 Overview

**SkillSum Attendance Management System** is an enterprise-grade, modern SaaS attendance and student lifecycle platform. Designed for schools, colleges, coaching institutes, universities, and commercial educational organizations, it provides real-time turnout tracking, smart multi-status attendance marking, role-based access control (RBAC), advanced reports, and offline-first PWA reliability.

---

## ✨ Key Features

### 1. Executive Real-Time Dashboard
- **Instant Turnout Metrics**: Total Enrolled Students, Present Today, Absent Today, Late Arrivals, Students on Authorized Leave, and Turnout Percentage.
- **Interactive Velocity Charts**: 7-day trend line charts (Present vs. Absent) and Turnout Status breakdown doughnut charts (powered by Chart.js).
- **Time-Range Filters**: Filter metrics dynamically by Daily, 7 Days, or 30 Days.
- **Smart Defaulter Alerts**: Automatic tracking of students below attendance thresholds (e.g., < 75%).
- **Live Audit Stream**: Real-time activity log tracking institutional actions.

### 2. Smart Attendance Console
- **Comprehensive Status Tracking**: Present (P), Absent (A), Late (L), Half Day (HD), and Leave (LV).
- **Multi-Session Support**: Morning Session, Evening Session, or Full Day.
- **Class & Batch Filters**: Instant class-wise grouping and filtering.
- **Bulk Actions**: Fast 1-click "Mark All Present" or "Mark All Absent".
- **Duplicate Prevention**: Enforced single record per student per session/date.
- **Attendance Verification & Locking**: Authorized administrators can lock a date's attendance to prevent alterations.

### 3. Student Lifecycle Management (CRUD)
- **Detailed Student Profiles**: Student ID / Roll Number, Full Name, Email, Phone, Class, Batch, Department, and Enrollment Date.
- **Complete CRUD**: Create, Read, Update, and Delete with input validation and duplicate ID prevention.
- **Bulk Import**: Seamless bulk student ingestion via Excel (`.xlsx`) or CSV files.
- **Bulk Export**: Instant export of student rosters to Excel and CSV.
- **Student Profile Modal**: View complete contact details, attendance rates, and historical attendance timeline.

### 4. Advanced Reports & Analytics
- **Multi-Category Reports**: Daily Register, Defaulter Audit (< 75%), Absentee Log, Late Arrivals, and Turnout Summary.
- **Enterprise Multi-Format Exports**: PDF (official branded layout with dual-signatures), Excel (`.xlsx`), CSV, and Print.

### 5. Role-Based Access Control (RBAC)
- **Super Admin**: Full platform authority, user role assignments, system settings, database backup/restore, and audit logs.
- **Admin**: Student CRUD, teacher assignments, attendance approval, locking, and report exports.
- **Teacher**: Class attendance marking, assigned student view, and basic report viewing.

### 6. Leaves & Holiday Management
- **Leave Applications**: Record and approve student leaves (Medical, Academic, Casual). Approved leaves automatically reflect as "Leave" in attendance registers.
- **Institutional Holiday Calendar**: Add national holidays, festivals, and academic breaks.

### 7. Progressive Web App (PWA) & Offline-First Sync
- **Installable Desktop/Mobile App**: Custom SkillSum PWA icons (192px, 512px, Apple Touch, Favicon).
- **Safe Offline Queue**: Changes made while offline are safely queued in local storage.
- **Conflict-Safe Sync**: Automatically synchronizes queued entries to Firebase Realtime Database upon reconnecting.

---

## 🎨 Brand Identity & Design System

- **Official Brand**: SkillSum Innovations
- **Brand Palette**: Forest Emerald (`#047857`, `#059669`, `#10b981`), Light Green (`#ecfdf5`, `#d1fae5`), Cream/Ivory (`#fbfbf5`, `#f4f2ea`), and Navy Slate (`#032149`).
- **Typography**: Plus Jakarta Sans & Inter.
- **Dual Themes**: Complete Light & Dark modes with persistent user preference.

---

## 🛠 Repository Structure

```text
skillsum-attendance/
├── index.html                   # Main single-page application console
├── Login.html                   # Dedicated authentication portal
├── README.md                    # Product documentation
├── CONTRIBUTING.md              # Contribution and Git workflow guide
├── .gitignore                   # Professional ignore rules (secrets, logs, OS)
├── .env.example                 # Environment variables template
├── package.json                 # npm scripts, test targets and metadata
│
├── css/
│   ├── styles.css               # Main modular CSS entry point
│   ├── themes.css               # Design tokens, color scales & light/dark variables
│   ├── components.css           # UI components: cards, tables, buttons, badges, modals
│   └── responsive.css           # Layout architecture, mobile drawer & print styles
│
├── js/
│   ├── app.js                   # Main application coordinator & event bindings
│   ├── firebase-config.js       # Firebase Realtime Database & offline synchronization
│   ├── auth.js                  # Authentication, Google OAuth & RBAC logic
│   ├── reports.js               # Report generation, PDF/Excel/CSV export engines
│   ├── notifications.js         # Toasts and notification drawer controller
│   └── utils.js                 # HTML entity escaping (XSS), formatting, helpers
│
├── images/
│   ├── logo/
│   │   └── skillsum_logo.png    # Official SkillSum logo (untouched)
│   ├── icons/
│   │   ├── icon-192.png         # 192x192 PWA maskable icon
│   │   ├── icon-512.png         # 512x512 PWA maskable icon
│   │   └── apple-touch-icon.png # 180x180 iOS icon
│   └── favicon/
│       ├── favicon.ico          # Multi-resolution favicon
│       └── favicon.png          # 64x64 PNG favicon
│
├── config/
│   └── app-config.js            # Centralized application constants & settings
│
├── database/
│   ├── firebase.rules.json      # Hardened Firebase Realtime Database rules
│   └── documentation/
│       └── SCHEMA.md            # Complete database schema reference
│
├── tests/
│   ├── unit/                    # Unit tests (escaping, calculations, formatters)
│   ├── integration/             # Integration tests (attendance marking, duplicate prevention)
│   └── security/                # Security tests (XSS neutralization, RBAC whitelisting)
│
├── docs/
│   ├── DEPLOYMENT.md            # Production deployment guide
│   ├── SECURITY.md              # Application security policy & threat model
│   ├── FIREBASE.md              # Firebase setup & security guide
│   └── DATABASE.md              # Tenancy architecture & database model
│
├── .github/
│   └── workflows/
│       └── ci.yml               # Automated CI/CD pipeline (syntax, security, tests)
│
└── public/
    ├── manifest.json            # Web App Manifest
    └── sw.js                    # Service Worker with offline caching
```

---

## 💻 Quick Start & Development

### 1. Clone & Setup
```bash
git clone https://github.com/skillsum-innovations/attendance-system.git
cd attendance-system
cp .env.example .env
```

### 2. Run Local Development Server
```bash
# Using Python
python -m http.server 8080

# Or using Node.js
npm run serve
```
Open [http://localhost:8080](http://localhost:8080) in your browser.

### 3. Run Automated Tests & Quality Checks
```bash
# Run all unit, integration, and security tests
npm test

# Run JavaScript syntax check
npm run lint:js

# Run full CI suite locally
npm run ci
```

---

## 🔒 Security & Git Policies

1. **Zero Secret Commits**: Never commit `.env`, `*serviceAccount*.json`, or private cloud credentials.
2. **Branching Model**:
   - `main`: Protected production branch.
   - `develop`: Staging & integration branch.
   - `feature/*`: Feature branches.
   - `fix/*`: Bugfix branches.
3. **CI Validation**: Every pull request must pass the GitHub Actions CI pipeline (`.github/workflows/ci.yml`) before merging.

---

## 📦 Android builds

Signed APKs are published in [SkillSum-Attendance-Releases](https://github.com/Alex0775edu/SkillSum-Attendance-Releases) — the app source itself stays private.

---

## Author

**Aditya Kumar** — Computer Science student and founder of SkillSum Innovations.

- GitHub: [@Alex0775edu](https://github.com/Alex0775edu)
- LinkedIn: [aditya-kumar-cse](https://www.linkedin.com/in/aditya-kumar-cse/)
- Email: aaditya0775@gmail.com
- Website: [skillsum.in](https://skillsum.in)
