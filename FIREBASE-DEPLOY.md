# Firebase rules deploy — 5 minute ka kaam

Repo me do files hain:

- `database.rules.json` — root pe, paste karne ke liye ready (yahi use karo)
- `database/firebase.rules.json` — wahi content, purani jagah pe

Live database abhi purane, dheele rules pe chal raha hai. Test karke dekha tha:
apne hi workspace me kachra likha ja sakta hai (600-character member key, status
"HACKED_STATUS", `students` ko plain string). Neeche wale rules ye rok dete hain.

## 1. Rules paste karo

1. https://console.firebase.google.com/project/attendance-aaditech/database/attendance-aaditech-default-rtdb/rules
2. Top pe project `attendance-aaditech` aur database `attendance-aaditech-default-rtdb` check karo.
3. Poora editor content select karo (Ctrl+A) aur delete karo.
4. `database.rules.json` ka poora content paste karo.
5. **Publish** dabao.

Publish ke baad Console upar "Rules published" dikhata hai. Galti ho to
**Rules history** se ek click me purana version wapas aa jata hai.

CLI se karna ho to (Firebase CLI installed + `firebase login`):

```
firebase deploy --only database --project attendance-aaditech
```

## 2. Smoke test (Publish ke turant baad)

App kholo, login karo, aur ye paanch cheezein karo:

1. **Student add** — Members → Add Student → naam + PRN → Save. (Rules me name/rollNo validation hai.)
2. **Attendance save** — Smart Attendance → kisi ek din 2-3 students mark karo → Save Attendance. Toast "Saved & synced" aana chahiye.
3. **Leave approve** — Leaves & Holidays → ek leave approve karo.
4. **Date lock** — Attendance page pe Lock dabao, phir Unlock.
5. **Settings save** — System Settings → institute name badlo → Save.

Agar inme se koi fail ho (toast me "Permission denied" aaye):
Console → Rules history → pichhla version → Restore. Phir mujhe batao, main
rules ko us hisse me dheela kar dunga.

## 3. Firebase Authentication settings (Console se, ek baar)

https://console.firebase.google.com/project/attendance-aaditech/authentication

**Sign-in method tab**
- Email/Password: **Enabled** (Google bhi Enabled rakho).
- Email link (passwordless): chaho to off rakho.

**Settings → User actions**
- **Email enumeration protection**: ON. (Warna koi bhi email pe "account exists?" check kar sakta hai.)

**Settings → Password policy**
- Minimum length: **8**
- Require a number: ON (chaho to uppercase bhi)
- Ye app ke Register page se strong hai — Register page pe abhi 6 hai, isliye
  policy 8 karne ke baad naye users ko 8+ hi daalna hoga. Purane users par
  asar nahi padega.

**Templates → Email address verification**
- Customise karo (SkillSum naam, skillsum.in link) aur chaho to
  "Email verification" ko app me enforce karne ke liye bolo — abhi app
  unverified accounts ko bhi andar leta hai.

**Authorized domains**
- Sirf wahi domains rakho jo use hote hain: `attendance-system-five-fawn.vercel.app`,
  `skillsum.in`, `localhost`. Extra hata do.

## 4. Jo Console se hi hota hai (code se nahi)

- **Backups**: Realtime Database → Backups (Blaze plan chahiye). Ya app ke
  Settings → Backup se mahine me ek JSON download.
- **Usage alerts**: Project settings → Usage and billing → budget alert.
- **App Check**: baad me, jab app stable ho (Play Integrity + reCAPTCHA).
