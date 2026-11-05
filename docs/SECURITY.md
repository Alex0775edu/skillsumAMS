# SkillSum Attendance Management System — Application Security Policy & Threat Model
**Version 2.1.0 — Phase 3.1 Security Remediation**

**SkillSum Innovations**  
*Website: https://skillsum.in | Tagline: Innovate. Build. Grow. | Slogan: Building Mastery & Success.*

---

## 1. Security Overview

The SkillSum Attendance Management System enforces an enterprise defense-in-depth security model spanning the presentation tier, client-side RBAC state machine, serverless API gateway, and Firebase cloud security rules.

All trust boundaries are strictly enforced: **no user or client is trusted to declare their own privileges, no email domain auto-escalates to administrator, and no unapproved account can access institutional registers.**

---

## 2. Threat Vector Analysis & Mitigation (Phase 3.1 Hardened)

| Threat Vector | Severity | Vulnerability Description | Mitigation Mechanism Applied | Verification Status |
| :--- | :--- | :--- | :--- | :--- |
| **Domain-Based Auto-Elevation** | **Critical** | Users registering with `@skillsum.in` previously received automatic `super_admin` access. | **Eliminated**: Completely removed domain-based role evaluation. All new accounts are granted immediate personal workspace access with private UID data ownership. | **Verified (Pass)** |
| **Arbitrary User Default Access** | **High** | Previously, newly registered non-admin users defaulted to role `teacher`. | **Eliminated**: New registrations cannot access class records or attendance marking until explicitly approved by an authorized Administrator. | **Verified (Pass)** |
| **Client-Side Self-Role Escalation** | **Critical** | Users could alter their own role via settings or direct profile updates. | **Blocked**: Both client controllers (`SkillSumAuth.assignUserRole`) and Firebase Security Rules prohibit users from modifying `role`, `status`, or `institutionId`. | **Verified (Pass)** |
| **Unauthenticated Cloud Access** | **Critical** | Anonymous internet users scraping database records via Firebase REST API. | **Blocked**: Top-level default-deny rules (`.read: false`, `.write: false`). Probed live endpoint `/.json` returns `HTTP 401 Unauthorized`. | **Verified (Pass)** |
| **Cross-Institution Data Tampering** | **High** | Administrators or teachers from Institution A viewing or editing Institution B records. | **Blocked**: Multi-tenant institution boundary enforced in rules: `root.child('users').child(auth.uid).child('institutionId').val() === $institutionId`. | **Verified (Pass)** |
| **Past Attendance Forgery** | **High** | Finalized past attendance records modified retroactively. | **Blocked**: Date-locking engine (`lockedDates/$date/locked`). Once locked, non-super-admins cannot overwrite or delete attendance data. | **Verified (Pass)** |
| **Stored & Reflected XSS** | **High** | Script tags (`<script>`) or event handlers (`<img onerror=...>`) injected in student names or notes. | **Neutralized**: All student and profile dynamic inputs undergo `SkillSumUtils.escapeHTML()` entity encoding before DOM insertion. | **Verified (Pass)** |
| **API Abuse & Burst Flooding** | **Medium** | Unrestricted requests causing denial-of-service or database quote exhaustion. | **Mitigated**: Sliding-window rate limiter on backend gateway: 100 requests/minute per IP, 10 req/min on admin endpoints. Exceeding calls receive `HTTP 429`. | **Verified (Pass)** |
| **Large Payload Flooding** | **Medium** | Megabyte-sized payloads exhausting server memory. | **Mitigated**: Gateway enforces a strict 1MB maximum payload safety threshold, returning `HTTP 413 Payload Too Large`. | **Verified (Pass)** |
| **Cross-Origin Request Forgery** | **Medium** | Malicious origins sending requests with forged client headers. | **Mitigated**: Strict CORS origin whitelist (`https://skillsum.in`, `http://localhost:8080`) rejecting unauthorized origins. | **Verified (Pass)** |

---

## 3. Role-Based Access Control (RBAC) Specification

| Role | Approval Status | Permissions | Self-Escalation Allowed? |
| :--- | :--- | :--- | :--- |
| **`teacher`** | `approved` | Full management of personal students, attendance registers, exports, and analytics. | **No** |
| **`student`** | `approved` | View own attendance percentage, personal timetable, and leaves. | **No** |
| **`teacher`** | `approved` | Mark daily attendance for assigned classes; submit leaves. Cannot unlock dates. | **No** |
| **`admin`** | `approved` | Manage students, view reports, approve teacher accounts, lock attendance dates for own institution. Cannot create Super Admins. | **No** |
| **`super_admin`** | `approved` | Unrestricted operational control: institutional multi-tenancy, promote Admins, system backup & disaster recovery. | **No** |

---

## 4. Secret Protection & API Security Architecture

1. **Client-Visible vs Server-Side Secrets**:
   - The Firebase Web Configuration API key (`AIzaSy...`) is a public client identifier. Data protection is handled by Firebase Authentication and Database Security Rules, NOT by hiding the client key.
   - All private credentials (e.g. `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT_KEY`, `ADMIN_GATEWAY_SECRET`) remain strictly in server-side environments (`.env`, never committed to Git).
2. **Git Secrets Prevention**:
   - `.gitignore` ignores all `.env*`, `*.pem`, `*.key`, and `*serviceAccount*.json` files.
   - GitHub Actions CI scans repository pushes to ensure no `.env` files or private keys are committed.

---

## 5. Security Testing Commands

Run the full security test suite:
```bash
npm test
```

Run specialized security and RBAC verification:
```bash
npm run test:security
```

Run JavaScript syntax and integrity linting:
```bash
npm run lint:js
```

---

## 6. Vulnerability Disclosure

To report a vulnerability or security incident, email `security@skillsum.in` with proof-of-concept steps. We acknowledge receipt within 24 hours.
