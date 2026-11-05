# SkillSum Attendance Management System — Complete User Guide

**Product Version:** 2.1.0  
**Company:** SkillSum Innovations &bull; [https://skillsum.in](https://skillsum.in)  
**Tagline:** Innovate. Build. Grow. &bull; **Slogan:** Building Mastery & Success.

---

## Table of Contents
1. [Getting Started & Authentication](#1-getting-started--authentication)
2. [Executive Dashboard Overview](#2-executive-dashboard-overview)
3. [Student Directory Management](#3-student-directory-management)
4. [Smart Attendance Recording](#4-smart-attendance-recording)
5. [Attendance Reports & Data Exports](#5-attendance-reports--data-exports)
6. [Leaves & Academic Holidays](#6-leaves--academic-holidays)
7. [User Roles & Access Permissions](#7-user-roles--access-permissions)
8. [System Settings & Data Recovery](#8-system-settings--data-recovery)
9. [Troubleshooting Common Issues](#9-troubleshooting-common-issues)

---

## 1. Getting Started & Authentication

### 1.1 Accessing the Application
- Open any modern browser (Google Chrome, Microsoft Edge, Safari, Firefox) and navigate to your deployed domain (or `http://localhost:8080`).
- The application automatically registers the SkillSum service worker for instant offline availability.
- To install as an app on your desktop or mobile device, click the **"Install App"** pill in the top navigation bar.

### 1.2 Signing In
1. Click **"Sign In"** in the top navigation bar or visit `Login.html`.
2. Choose your preferred authentication method:
      - **Email & Password**: Enter your registered email address and password, then click **"Sign In to Portal"**.
3. **First-Time Users / New Registrations**:
   - Click **"Create New Account"**.
   - Registration is 100% free with immediate access.
   - Upon registration, your account is automatically logged in and provisioned with its own private cloud workspace partitioned by your Firebase Authentication UID.

### 1.3 Secure Logout
- Click on your profile avatar or the **"Sign Out"** button in the header/settings to invalidate session tokens and return to guest mode.

---

## 2. Executive Dashboard Overview

The dashboard aggregates institutional metrics in real time based on active database records:

| Metric Card | What It Measures | Interpretation & Action |
| :--- | :--- | :--- |
| **Total Students** | Active students enrolled across all registered classes. | Total headcount of students currently tracked in the database. |
| **Present Today** | Number of students marked present during today's active session. | Real-time classroom attendance count. |
| **Absent Today** | Students flagged absent in today's active session. | Useful for immediate parent communication or absenteeism audits. |
| **Late Arrivals** | Students recorded with status `late`. | Helps identify chronic tardiness patterns. |
| **Attendance %** | `(Present + Late/2) / Total Possible * 100` | Weighted operational attendance performance for the institution. |

### Visual Analytics
- **Today's Attendance Split**: Interactive doughnut chart breaking down Present, Absent, Late, and Leave proportions.
- **7-Day Attendance Trends**: Responsive line chart tracking attendance fluctuations across the week.
- **Low Attendance Defaulter Alerts**: Displays students with cumulative attendance below the configured threshold (default: 75%).

---

## 3. Student Directory Management

### 3.1 Adding a New Student
1. Navigate to **Students Directory** (`view-students`) from the sidebar.
2. Click **"+ Add New Student"**.
3. Enter required details:
   - **Full Name**: e.g. "Aditya Kumar" (1–100 characters).
   - **Roll Number**: Unique student identifier (e.g. "ST-101"). *Duplicates are automatically rejected.*
   - **Class / Division**: e.g. "Class 10-A", "Class 12-B".
   - **Guardian Email / Phone**: Contact details for notification dispatches.
4. Click **"Save Student"**.

### 3.2 Editing & Deleting
- **Search**: Use the real-time search bar to filter by student name, roll number, or class.
- **Edit**: Click the blue edit icon (<i class="fas fa-edit"></i>) on any student card/table row.
- **Delete**: Click the red trash icon (<i class="fas fa-trash"></i>) and confirm the prompt.

### 3.3 Bulk Import & Export
- **Export CSV / Excel**: Click **"Export Students"** to download the complete directory for spreadsheets.
- **Bulk CSV Import**: Click **"Bulk Import"** to upload a CSV file following the standard column header structure (`Name, RollNo, Class, Email, Phone`).

---

## 4. Smart Attendance Recording

### 4.1 Step-by-Step Marking Workflow
1. Navigate to **Smart Attendance** (`view-attendance`).
2. Select the **Class / Batch** from the dropdown (e.g. "Class 10-A").
3. Select the **Attendance Date** (defaults to today).
4. Choose the **Session**: `Morning` or `Afternoon`.
5. The student list populates automatically:
   - Click **"P"** (Green) for **Present**.
   - Click **"A"** (Red) for **Absent**.
   - Click **"L"** (Amber) for **Late**.
   - Click **"Lv"** (Blue) for **Approved Leave**.
6. Quick Bulk Actions:
   - Click **"Mark All Present"** to instantly set all students in the class to present.
7. Click **"Save & Sync Attendance"** to persist records to the cloud database and offline cache.

### 4.2 Attendance Locking
- Finalized dates can be locked by an Administrator via the **"Lock Date"** button.
- Once locked, attendance records on that date are protected against accidental edits. You can unlock the date at any time if adjustments are needed.

---

## 5. Attendance Reports & Data Exports

### 5.1 Generating Reports
1. Navigate to **Reports & Analytics** (`view-reports`).
2. Select report parameters:
   - **Filter Mode**: Daily, Weekly, Monthly, or Custom Date Range.
   - **Class**: Specific class or All Classes.
   - **Student**: Filter by individual student or class roster.
3. Click **"Generate Report"**.

### 5.2 Exporting Formats
- **PDF Report**: Generates a professional, print-ready document featuring the official SkillSum logo, institution header, student table, and summary metrics.
- **Excel Spreadsheet (.xlsx)**: Exports comprehensive workbook rows for spreadsheet analysis.
- **CSV**: Lightweight plain text export compliant with RFC 4180.
- **Print**: Opens native browser print dialog with print-optimized CSS styles.

---

## 6. Leaves & Academic Holidays

### 6.1 Leave Applications
- Navigate to **Leaves & Holidays** (`view-leaves`).
- Submit a leave request specifying Student Name, Start Date, End Date, and Reason.
- Administrators can review pending leaves and mark them **"Approved"** or **"Rejected"**. Approved leaves automatically reflect as `leave` status during attendance calculations.

### 6.2 Academic Calendar & Holidays
- Add scheduled institutional holidays (e.g. National Holidays, Winter Break).
- Holidays are excluded from defaulter denominator calculations, ensuring students are not unfairly penalized.

---

## 7. User Roles & Access Permissions

| Permission Capability | Super Admin | Admin | Teacher | Student |
| :--- | :---: | :---: | :---: | :---: |
| View Dashboard & Analytics | <i class="fas fa-check"></i> | <i class="fas fa-check"></i> | <i class="fas fa-check"></i> | <i class="fas fa-check"></i> |
| Mark Daily Attendance | <i class="fas fa-check"></i> | <i class="fas fa-check"></i> | <i class="fas fa-check"></i> (Assigned) | <i class="fas fa-times"></i> |
| Lock / Unlock Past Dates | <i class="fas fa-check"></i> | <i class="fas fa-check"></i> | <i class="fas fa-times"></i> | <i class="fas fa-times"></i> |
| Add / Edit / Delete Students | <i class="fas fa-check"></i> | <i class="fas fa-check"></i> | <i class="fas fa-times"></i> | <i class="fas fa-times"></i> |
| Approve New User Accounts | <i class="fas fa-check"></i> | <i class="fas fa-check"></i> | <i class="fas fa-times"></i> | <i class="fas fa-times"></i> |
| System Backup & Restore | <i class="fas fa-check"></i> | <i class="fas fa-times"></i> | <i class="fas fa-times"></i> | <i class="fas fa-times"></i> |

---

## 8. System Settings & Data Recovery

### 8.1 Institution Profile
- Configure **Institution Name**, **Academic Year**, and **Defaulter Threshold (%)** in the System Settings tab.
- Click **"Save Settings"** to commit configuration changes.

### 8.2 Database Backup & Disaster Recovery
- Click **"Download Full Backup"** to save an encrypted snapshot of all students, attendance registers, and settings as a `.json` file.
- To restore records, select a valid backup `.json` file in the **Restore Database** selector.

---

## 9. Troubleshooting Common Issues

| Issue | Probable Cause | Recommended Resolution |
| :--- | :--- | :--- |
| **"Registration Pending Approval"** | Account was created recently and awaits admin approval. | Contact your institution administrator (`admin@skillsum.in`) to assign your role. |
| **"Attendance Date Locked"** | The attendance date was locked to protect records. | Click the lock icon in the toolbar to unlock the date and make adjustments. |
| **Attendance not syncing** | Device is currently offline. | The system stores entries locally; records will sync automatically once internet connectivity is restored. |
| **Duplicate student roll number rejected** | Roll numbers must be globally unique per institution. | Check the existing students directory and assign a distinct roll number. |
| **PWA Install button not appearing** | Browser does not support PWA or already installed. | Ensure you are using Chrome/Edge on HTTPS or localhost; check browser address bar for install icon. |

---

*SkillSum Attendance Management System &bull; Official Product of SkillSum Innovations &bull; https://skillsum.in*

