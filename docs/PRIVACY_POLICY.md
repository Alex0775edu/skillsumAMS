# SkillSum Attendance Management System — Privacy Policy

**Effective Date:** November 5, 2026  
**Company:** SkillSum Innovations  
**Website:** [https://skillsum.in](https://skillsum.in) &bull; **Contact:** privacy@skillsum.in

---

> [!IMPORTANT]
> **Owner Legal Review Required**: This Privacy Policy document has been generated as a standard framework compliant with global privacy principles (GDPR, CCPA, and Indian Digital Personal Data Protection Act). The organization or repository owner must review, customize, and formally adopt this document prior to legal publication.

---

## 1. Introduction

SkillSum Innovations ("SkillSum", "we", "us", or "our") is dedicated to protecting the privacy and personal data of our users and the individuals whose records are managed via the **SkillSum Attendance Management System** ("Application" or "Service").

This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you access or use the Application.

---

## 2. Information We Collect

### A. Account & Authentication Data
When you register or authenticate using Email/Password or Google Sign-In:
- User display name
- Email address
- Google profile photo URL (for Google Sign-In users)
- Firebase Authentication Unique Identifier (UID)
- Account creation timestamp and last login timestamp

### B. Workspace & Organization Data
Data created and managed within your private workspace:
- Organization name, code, contact information, and organization type
- Branches, campuses, classes, departments, sections, and batches
- Member records (students, employees, faculty, or attendees), including name, ID / roll number, email, phone number, and gender
- Attendance records, timestamps, status (Present, Absent, Late, Leave), notes, and date lock flags

### C. Technical & Usage Information
- Local storage data (temporary session cache, user preference toggles, onboarding status)
- Service worker and PWA caching data

---

## 3. How We Use Your Information

SkillSum uses the collected data strictly for:
1. Providing and maintaining your personal attendance management workspace.
2. Authenticating your identity and preventing unauthorized access.
3. Calculating real-time attendance analytics, defaulter warnings, and monthly aggregates.
4. Exporting reports in requested formats (PDF, Excel, CSV, Print).
5. Ensuring security, auditing access, and preventing abuse.

---

## 4. Gmail-Based Private Data Ownership & Multi-Tenant Isolation

SkillSum enforces strict tenant isolation:
- Every account is mapped to its unique Firebase Authentication UID (`users/${uid}`).
- Your data is strictly inaccessible to any other user or organization.
- We do **not** sell, rent, or monetize your personal or organization data to third parties.

---

## 5. Third-Party Services

The Application utilizes Google Firebase services:
- **Firebase Authentication**: For identity management and OAuth credential handling.
- **Firebase Realtime Database**: For cloud storage and synchronization.

Please review [Google Privacy Policy](https://policies.google.com/privacy) for details on how Google handles cloud infrastructure data.

---

## 6. Data Retention & Deletion

- Your workspace data is retained for as long as your account is active.
- Users have full autonomy to export their data via **Settings** &rarr; **Backup Database (JSON)** at any time.
- If you wish to permanently delete your account and associated records, submit a deletion request to `privacy@skillsum.in` or trigger account deletion through the workspace settings.

---

## 7. Security Measures

We implement administrative, technical, and physical safeguards including:
- HTTPS encryption in transit.
- Firebase Realtime Database server-side security rules enforcing UID-level authorization.
- Input sanitization against Cross-Site Scripting (XSS).
- Session invalidation and memory purging upon logout.

---

## 8. Contact Us

If you have questions, concerns, or requests regarding this Privacy Policy, please contact:
- **SkillSum Innovations Privacy Office**: `privacy@skillsum.in`
- **Official Website**: [https://skillsum.in](https://skillsum.in)
- **Support Portal**: `support@skillsum.in`

