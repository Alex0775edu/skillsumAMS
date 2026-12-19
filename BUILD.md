# Android app build karne ka tarika

App Capacitor shell hai jo `www/` folder ke web app ko APK me daalta hai.
**`www/` repo me already synced hai** (index.html, css/mobile.css, js/native.js sab
latest), isliye `npm` chalane ki zarurat nahi. Seedha Android Studio ya Gradle se
build karo.

Agar baad me HTML/CSS/JS badlo, to root files ke saath `www/` bhi update karna
(ya Node ho to `npm run android:sync` chala dena).

---

## 1. VS Code terminal se (copy-paste)

VS Code me project folder kholo (`Ctrl + ~` se terminal). JDK 17 aur Android SDK
pehle se installed hain.

```powershell
# 1) latest code
git pull

# 2) purana build saaf karo
cd android
.\gradlew.bat clean

# 3) release APK banao (unsigned)
.\gradlew.bat assembleRelease
```

APK yahan banti hai:

```
android\app\build\outputs\apk\release\app-release-unsigned.apk
```

### Keystore (sirf pehli baar)

Agar `skillsum-release.keystore` nahi hai to banao — **repo ke bahar** rakho
(jaise `C:\keys\`). Password khud daalna, yaad rakhna:

```powershell
keytool -genkey -v -keystore C:\keys\skillsum-release.keystore -alias skillsum `
  -keyalg RSA -keysize 2048 -validity 10000
```

### Sign + align karo

```powershell
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
$bt  = "$sdk\build-tools\35.0.0"      # apna build-tools version daalo

& "$bt\zipalign.exe" -v -p 4 `
  app\build\outputs\apk\release\app-release-unsigned.apk `
  app\build\outputs\apk\release\app-release-aligned.apk

& "$bt\apksigner.bat" sign `
  --ks C:\keys\skillsum-release.keystore --ks-key-alias skillsum `
  --out app\build\outputs\apk\release\SkillSum-Attendance-1.2.3.apk `
  app\build\outputs\apk\release\app-release-aligned.apk
```

Check karo signature theek hai:

```powershell
& "$bt\apksigner.bat" verify --print-certs `
  app\build\outputs\apk\release\SkillSum-Attendance-1.2.3.apk
```

Final APK: `android\app\build\outputs\apk\release\SkillSum-Attendance-1.2.3.apk`

### Play Store ke liye AAB

```powershell
cd android
.\gradlew.bat bundleRelease
```

Output: `android\app\build\outputs\bundle\release\app-release.aab`
(Android Studio se sign karna: Build → Generate Signed Bundle → AAB.)

### Release publish

https://github.com/Alex0775edu/SkillSum-Attendance-Releases/releases →
**Draft a new release** → tag `v1.2.3` → APK attach → notes likho → Publish.

---

## 2. Android Studio se (bina terminal)

1. Android Studio → **Open** → is repo ka `android` folder select karo.
2. Gradle sync hone do (JDK 17: Settings → Build Tools → Gradle → Gradle JDK).
3. **Build → Generate Signed Bundle / APK**
4. **APK** select karo → Next
5. Keystore path (`C:\keys\skillsum-release.keystore`), alias `skillsum`, passwords
6. **release** build variant → Finish
7. APK yahan milegi: `android\app\build\outputs\apk\release\`

Play Store ke liye step 4 me **Android App Bundle** select karo.

---

## 3. Antigravity / AI agent ko dene ke liye prompt

```
Build and sign the release APK for this Android project.

Project: the repository root is the current working directory; the Android
project is in ./android (Capacitor app, applicationId in.skillsum.attendance).

Environment: Windows with JDK 17 and the Android SDK already installed
(ANDROID_HOME set). No npm/Node is required — the web app is already copied
into www/ and synced.

Do this:
1. cd android
2. Run: .\gradlew.bat clean assembleRelease
3. If the build fails, show me the exact error and fix only what is needed
   (do not upgrade Gradle, AGP or Capacitor versions).
4. Sign the APK with the existing keystore at C:\keys\skillsum-release.keystore,
   alias "skillsum". If that keystore does not exist, create it with keytool
   (RSA 2048, validity 10000) and ask me for the passwords — never hardcode
   or print them.
5. Use zipalign (4-byte alignment) and apksigner from build-tools to produce
   android\app\build\outputs\apk\release\SkillSum-Attendance-1.2.3.apk
6. Run apksigner verify --print-certs on the final APK and show me the output.
7. Tell me the final APK path and its file size.

Do not change app code, version numbers (versionCode 4 / versionName 1.2.3),
or any Firebase configuration.
```

---

## 4. Version bump (har naye release pe)

`android/app/build.gradle`:

```gradle
versionCode 5          // har upload pe +1
versionName "1.2.4"
```

Abhi `versionCode 4` / `versionName "1.2.3"` hai (pichhla release v1.2.2 tha).
Agar Play Store / installed app ka versionCode 4 se zyada nikle to ise usse
bada karo, warna update install nahi hoga.

## 5. Jo code me already set hai

- `capacitor.config.json` — app id `in.skillsum.attendance`, light background, mixed content off
- `AndroidManifest.xml` — `allowBackup=false`, `usesCleartextTraffic=false`, sirf INTERNET permission
- `res/values/colors.xml` — brand colours (is file ke bina build fail hota hai)
- `res/values/styles.xml` — green status/navigation bar, light icons, splash theme
- `js/native.js` — hardware back button (dialog → dashboard → exit) + status bar colour
- `css/mobile.css` — safe-area (notch), header layout, touch targets, spacing

## 6. Common errors

| Error | Fix |
|---|---|
| `SDK location not found` | `android/local.properties` me `sdk.dir=C:\\Users\\<you>\\AppData\\Local\\Android\\Sdk` |
| `Unsupported class file major version` | JDK 17 chuno (Gradle JDK setting) |
| `resource color/colorPrimary not found` | `res/values/colors.xml` missing hai |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Purani app uninstall karo, ya wahi keystore use karo |
| Fix app me nahi dikh raha | `www/` update nahi hua, ya purani APK install hai |
