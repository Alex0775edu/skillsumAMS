# Building the Android APK / AAB

The Android app is a Capacitor shell around the web app in this repository.
`www/` is what gets bundled into the APK, so the web files have to be copied
there before every build. `npm run sync:www` does that for you.

These steps are for a **Windows** laptop (PowerShell). macOS/Linux: same
commands, use `./gradlew` instead of `.\gradlew.bat`.

## 1. Install once

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20 or newer | https://nodejs.org |
| JDK | **17** | Capacitor 7 needs 17. Android Studio bundles one (Settings → Build Tools → Gradle → Gradle JDK). |
| Android SDK | Platform 35 + Build-Tools 35 | Easiest: install Android Studio, then SDK Manager. |
| Gradle | not needed | The repo ships the Gradle wrapper (`gradlew.bat`). |

Set the SDK path once (replace with your own folder):

```powershell
setx ANDROID_HOME "$env:LOCALAPPDATA\Android\Sdk"
setx PATH "$env:PATH;$env:LOCALAPPDATA\Android\Sdk\platform-tools"
```

Close and reopen PowerShell, then check:

```powershell
java -version
adb --version
```

## 2. Copy the web app into the Android project

```powershell
npm install
npm run android:sync
```

`npm run android:sync` = `npm run sync:www` (root → `www/`) + `npx cap sync android`
(plugin registration + `www/` → `android/app/src/main/assets/public`).

Run it after **every** change to HTML/CSS/JS. Skipping it is the usual reason
"my fix is not in the APK".

## 3. Version bump (every release)

`android/app/build.gradle`:

```gradle
versionCode 3          // must increase by 1 for every upload
versionName "1.2"      // what users see
```

## 4. Create the signing keystore (once, keep it safe)

```powershell
keytool -genkey -v -keystore skillsum-release.keystore -alias skillsum `
  -keyalg RSA -keysize 2048 -validity 10000
```

- Store `skillsum-release.keystore` **outside the repo** (never commit it).
- Back it up. If it is lost you cannot update the app on Play Store again.
- Remember the store password and the key password.

## 5a. Build a signed APK (sideload / direct download)

Easiest: open the `android/` folder in Android Studio →
**Build → Generate Signed Bundle / APK → APK →** pick the keystore → **release**.

Command line, unsigned build first:

```powershell
cd android
.\gradlew.bat assembleRelease
```

Output: `android\app\build\outputs\apk\release\app-release-unsigned.apk`

Sign and align it:

```powershell
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
& "$sdk\build-tools\35.0.0\zipalign.exe" -v -p 4 `
  app\build\outputs\apk\release\app-release-unsigned.apk `
  app\build\outputs\apk\release\app-release-aligned.apk

& "$sdk\build-tools\35.0.0\apksigner.bat" sign `
  --ks ..\..\skillsum-release.keystore --ks-key-alias skillsum `
  --out app\build\outputs\apk\release\SkillSum-Attendance-1.2.apk `
  app\build\outputs\apk\release\app-release-aligned.apk
```

## 5b. Build an AAB (required for Play Store)

```powershell
cd android
.\gradlew.bat bundleRelease
```

Output: `android\app\build\outputs\bundle\release\app-release.aab`
Sign it in Android Studio (Build → Generate Signed Bundle) or with `jarsigner`.

## 6. Publish the release

1. Go to https://github.com/Alex0775edu/SkillSum-Attendance-Releases/releases
2. **Draft a new release** → tag `v1.2` → title `v1.2`
3. Attach `SkillSum-Attendance-1.2.apk`
4. Release notes: list what changed (login, attendance marking, mobile layout,
   back button, status bar).
5. Publish.

## 7. What is already wired in the code

- `capacitor.config.json` — app id `in.skillsum.attendance`, light background,
  mixed content blocked.
- `AndroidManifest.xml` — `allowBackup=false`, `usesCleartextTraffic=false`,
  only the INTERNET permission.
- `res/values/styles.xml` — green status/navigation bar with light icons and a
  proper splash theme (`postSplashScreenTheme`), so the app does not open with a
  grey strip or a stuck splash.
- `res/values/colors.xml` — the brand colours the theme references. **The build
  fails without this file**, so keep it.
- `js/native.js` — Android hardware back button (close dialog → dashboard →
  exit) and status bar colour. Uses the `@capacitor/app` plugin.
- `css/mobile.css` — safe-area padding for the notch/status bar, header layout
  on phones, touch target sizes and spacing.

## 8. Common errors

| Error | Fix |
|---|---|
| `SDK location not found` | `ANDROID_HOME` not set, or `android/local.properties` missing. Add `sdk.dir=C:\\Users\\<you>\\AppData\\Local\\Android\\Sdk`. |
| `Unsupported class file major version` | Wrong JDK. Use JDK 17 (`java -version`). |
| `resource color/colorPrimary not found` | `res/values/colors.xml` is missing — restore it. |
| `@capacitor/app not found` while syncing | Run `npm install` before `npm run android:sync`. |
| Fix not visible in the app | You skipped `npm run android:sync`, or installed an older APK. |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Uninstall the old app first, or sign with the same keystore as before. |
