# SkillSum Attendance Management System — Firebase Architecture & Configuration

**SkillSum Innovations**  
*Website: https://skillsum.in | Tagline: Innovate. Build. Grow.*  
*Application Version: 2.4.0*

---

> [!IMPORTANT]
> **Owner Approval Notice**: Production Firebase database security rule updates, OAuth consent screen configurations, and App Check token provider deployments must be reviewed and deployed by the repository/project owner. The guidelines below describe the verified and audited architecture.

---

## 1. Firebase Architecture Overview

The SkillSum Attendance Management System leverages Google Firebase cloud infrastructure for authentication, real-time synchronization, and workspace isolation:

1. **Firebase Authentication**:
   - **Email/Password Provider**: Standard registration, login, email verification, and password reset.
   - **Google OAuth Provider (`google.com`)**: Scopes for `email` and `profile`, custom OAuth parameter `prompt: 'select_account'`.
   - **Sign-In Flow**: Dual-mode authentication using `signInWithPopup()` with automatic graceful fallback to `signInWithRedirect()` for mobile browsers and embedded WebViews.
   - **Profile Synchronization**: Automatic extraction and storage of Google profile photo (`photoURL`), display name (`displayName`), and email into the user's private workspace profile.
   - **Session Persistence**: `firebase.auth.Auth.Persistence.LOCAL` for persistent sessions across browser restarts, with explicit session purging on logout.

2. **Firebase Realtime Database (RTDB)**:
   - Root URL: `https://attendance-aaditech-default-rtdb.firebaseio.com`
   - Real-time WebSocket connection for sub-second updates.
   - Offline data caching and in-flight queueing via service worker and local memory structures.

---

## 2. Realtime Database Security Rules

Located at `database/firebase.rules.json`:

```json
{
  "rules": {
    ".read": false,
    ".write": false,

    "users": {
      "$uid": {
        ".read": "auth != null && auth.uid === $uid",
        ".write": "auth != null && auth.uid === $uid",

        "email": {
          ".validate": "!newData.exists() || (newData.isString() && newData.val().contains('@'))"
        },

        "students": {
          ".indexOn": ["rollNo", "name", "classId"],
          "$studentId": {
            ".validate": "newData.hasChildren(['id', 'name', 'rollNo'])",
            "name": { ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 100" },
            "rollNo": { ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 50" }
          }
        },

        "attendance": {
          "$date": {
            ".indexOn": [".value"]
          }
        },

        "lockedDates": {
          "$date": {
            ".validate": "newData.hasChildren(['locked'])"
          }
        }
      }
    }
  }
}
```

### Security Highlights:
- **Default Deny**: Root `.read: false` and `.write: false` prevents any unauthenticated or unauthorized indexing across the database.
- **Tenant Isolation**: Only `auth.uid === $uid` grants read and write access inside `users/$uid`. Cross-user data leakage is mathematically impossible at the database engine level.
- **Data Validation**: Enforces roll number strings, member name character bounds, email formatting, and locked date schemas.

---

## 3. Authorized Domains & OAuth Consent Configuration

To ensure seamless Google Sign-In and email verification, ensure the following domains are registered in the Firebase Console under **Authentication** &rarr; **Settings** &rarr; **Authorized domains**:

1. `localhost` (Local development)
2. `127.0.0.1` (Local loopback)
3. `attendance.skillsum.in` (Production domain)
4. `skillsum-attendance-management.web.app` (Firebase default staging domain)
5. `skillsum-attendance-management.firebaseapp.com` (Firebase default staging domain)

### Google OAuth Consent Screen:
- **App Name**: SkillSum Attendance Management System
- **User Support Email**: `info@skillsum.in`
- **Application Home Page**: `https://skillsum.in`
- **Privacy Policy**: `https://skillsum.in/privacy` (or embedded `docs/PRIVACY_POLICY.md`)
- **Terms of Service**: `https://skillsum.in/terms` (or embedded `docs/TERMS_OF_SERVICE.md`)
- **Authorized Domains**: `skillsum.in`, `firebaseapp.com`

---

## 4. Email Templates & SkillSum Branding

In Firebase Console under **Authentication** &rarr; **Templates**:

1. **Email Address Verification**:
   - Sender name: `SkillSum Innovations`
   - Reply-To: `support@skillsum.in`
   - Subject: `Verify your email for SkillSum Attendance System`
   - Body contains SkillSum official branding and prompt verification button.

2. **Password Reset**:
   - Sender name: `SkillSum Innovations`
   - Reply-To: `security@skillsum.in`
   - Subject: `Reset your SkillSum Attendance System password`
   - Message links user back to `Login.html`.

---

## 5. Firebase App Check Assessment

- **Current State**: Evaluated and documented.
- **Assessment**: Web App Check using **reCAPTCHA v3** or **reCAPTCHA Enterprise** protects Firebase RTDB endpoints from non-app API abuse.
- **Implementation Status**: Since App Check requires registering a production site key in the Google Cloud / Firebase Console, App Check SDK hooks have been designed in the client architecture and are ready for owner enablement when production site keys are provisioned.

---

## 6. Real-Time Backup and Disaster Recovery

- Each user has direct one-click backup capability under **Settings** &rarr; **"Backup Database (JSON)"**.
- System backup exports the full object model:
  - `profile`
  - `organization`
  - `students` (members)
  - `attendance`
  - `classes`, `branches`, `batches`
  - `lockedDates`
- Restoration verifies data structure before performing atomic merge into `users/${auth.currentUser.uid}`.
