# Production checklist — what is still needed

The code-side hardening is done (see the commit log). These items cannot be done from
the code: they need Firebase Console access, an Android signing key, or a decision.

## 1. Deploy the hardened database rules (required)

`database/firebase.rules.json` in this repo is **stricter than what the live database is
running**. Live testing showed the deployed rules accept arbitrary junk inside a user's
own workspace (for example a 600-character member key, a status value of
`HACKED_STATUS`, and `students` written as a plain string).

Deploy the file with either:

```
firebase deploy --only database
```

or Firebase Console → Realtime Database → Rules → paste the file → Publish.

Test after deploying: sign in, add a student, mark and save attendance, approve a leave,
lock a date. If any of those fail, roll back with Console → Rules history.

## 2. Firebase Auth settings (Console → Authentication)

- Enable **email verification** and decide whether unverified accounts may write data.
- Turn on **email enumeration protection**.
- Set a stronger password policy (Firebase default is 6 characters; 8+ with a number is
  reasonable for a school product).
- Review **authorized domains** and remove any you do not use.

## 3. Data protection (decisions)

- **Retention and export**: there is no server-side backup. Schedule a periodic JSON
  backup (the app's Settings → Backup) or enable Realtime Database backups on a Blaze plan.
- **Local cache**: the app keeps a copy of the workspace in the browser's localStorage.
  On a shared computer, use the browser's "clear site data" after a session, or ask for a
  "clear data on logout" option before wide rollout.
- **Multi-user organizations**: today every login owns a separate, private workspace.
  There is no admin/teacher role and no shared organization. If one school needs several
  staff on one dataset, that is a new feature (rules + role model), not a setting.

## 4. Android release

- Create a **keystore** and keep it safe; without it you cannot ship updates to the same
  Play Store listing.
- `versionCode` is still `1` in `android/app/build.gradle`. Increment it for every upload.
- Build a signed AAB (`bundleRelease`), not a debug APK, for Play Store distribution.
- Publish an app **privacy policy** and complete Play Console's Data safety form
  (the app collects names, emails, roll numbers and attendance).
- Consider Play App Signing so a lost keystore does not end the listing.

## 5. Hosting

- Vercel serves this repo as a static site. `vercel.json` now adds security headers and
  stops public access to `tests/`, `backend/`, `docs/`, `database/`, `android/` and the
  bundled zip.
- The Content-Security-Policy is in **report-only** mode. After confirming Google sign-in
  and every screen still work with no CSP violations in the browser console, change
  `Content-Security-Policy-Report-Only` to `Content-Security-Policy` in `vercel.json`.
- `backend/server.js` is a stub gateway, not deployed. If it is ever deployed, set
  `ADMIN_GATEWAY_SECRET` (there is no longer a default) and `TRUST_PROXY=1` behind a proxy.
