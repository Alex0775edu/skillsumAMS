# SkillSum Attendance Management System — Authentication & User Workspace Guide

**Company:** SkillSum Innovations &bull; [https://skillsum.in](https://skillsum.in)  
**Product Version:** 2.4.0 &bull; **Tagline:** Innovate. Build. Grow.

---

## 1. Authentication Philosophy: Pure Single-User Architecture

SkillSum Attendance Management System operates under a pure **Single-User Architecture**:

- **No Application Roles**: There are no "Admin", "Super Admin", "Teacher", or "Student" login roles.
- **No Administrator Approval**: Users do not wait for approval, verification tokens, or activation emails to access the software. Registration is 100% free and instantly active.
- **Equal Capabilities**: Every authenticated user has equal, unrestricted access to all features (Member directory, Smart Attendance, Analytics, Defaulters, Branches, Classes, Leaves, Settings, and Data Export).
- **Private Cloud Isolation**: All data is strictly isolated to the user's Firebase Authentication UID (`users/${uid}`). Two users logging in with different email or Google accounts have zero visibility into each other's data.

---

## 2. Dedicated Authentication Pages

The system separates login and registration into dedicated, distraction-free interfaces:

### A. Login Page (`Login.html`)
- **Direct Link**: `Login.html`
- **Fields**: Email Address, Password.
- **Features**:
  - Show / Hide password eye toggle.
  - "Remember Me" checkbox (controls persistent vs session authentication state).
  - "Forgot password?" modal for instant password recovery.
  - "Continue with Google" one-click OAuth button.
  - Link to `Register.html` for new users.

### B. Registration Page (`Register.html`)
- **Direct Link**: `Register.html`
- **Fields**: Full Name, Email Address, Password, Confirm Password.
- **Features**:
  - Live client-side password match validation and minimum 6-character check.
  - Automatic workspace provisioning upon account creation.
  - Instant redirect to `index.html` after registration (no manual second login step).
  - "Continue with Google" one-click registration.
  - Link back to `Login.html` for existing users.

---

## 3. Google Sign-In Integration

- Powered by Firebase Google OAuth Provider (`firebase.auth.GoogleAuthProvider`).
- Configured with `profile` and `email` scopes, and `prompt: 'select_account'` parameter.
- **Popup with Redirect Fallback**: The app calls `auth.signInWithPopup(googleProvider)`. If the browser or mobile WebView blocks popups (`auth/popup-blocked` or `auth/cancelled-popup-request`), it smoothly falls back to `auth.signInWithRedirect(googleProvider)`.
- **Profile Synchronization**: The user's Google display name and profile image URL (`photoURL`) are saved in the user's workspace profile and displayed on the top navigation bar avatar.
- **Idempotency**: Subsequent Google logins merge user details cleanly without overwriting existing data or creation timestamps.

---

## 4. Password Recovery & Email Verification

### Forgot Password Flow:
1. User clicks **"Forgot password?"** on `Login.html`.
2. A clean modal prompts for the user's registered email address.
3. Submitting triggers Firebase `auth.sendPasswordResetEmail(email, actionCodeSettings)`.
4. Firebase dispatches a secure password reset email containing a reset link with SkillSum branding.

### Email Verification Flow:
1. Users can verify their email address by clicking **"Verify Email"** inside the workspace profile settings.
2. Triggers `auth.currentUser.sendEmailVerification()`.
3. Verified status is saved in the user's profile and displayed on the dashboard.

---

## 5. Session Management & Logout

- **Persistent Sessions**: Sessions persist in `localStorage` across page reloads and browser restarts when "Remember Me" is enabled.
- **Secure Logout**:
  - Clicking the **Logout** button invokes `auth.signOut()`.
  - In-memory credentials, state objects, and cached tokens are immediately purged.
  - Browser redirects immediately to `Login.html`.
  - Back-button navigation cannot access workspace data after logout.

