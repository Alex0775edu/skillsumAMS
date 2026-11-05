# SkillSum Attendance Management System — Frequently Asked Questions (FAQ)

**Company:** SkillSum Innovations &bull; [https://skillsum.in](https://skillsum.in)  
**Product Version:** 2.4.0 &bull; **Tagline:** Innovate. Build. Grow.

---

### Q1: What is SkillSum Attendance Management System?
**A:** SkillSum Attendance Management System is a modern, cloud-synced Progressive Web Application (PWA) engineered by SkillSum Innovations. It provides educational institutions, businesses, coaching institutes, and factories with smart attendance recording, real-time analytics, member directories, automated defaulter tracking, and multi-format reports.

### Q2: Who can use this software?
**A:** Schools, universities, colleges, coaching academies, computer institutes, training centers, corporate offices, and factories. The software includes universal organization presets that adapt vocabulary across your entire dashboard.

### Q3: Is SkillSum Attendance mobile-friendly?
**A:** Yes. The application is built with a responsive mobile-first architecture. It adapts seamlessly to desktop monitors, tablets, and smartphones, and can be installed as a native-like PWA.

### Q4: How do I add members (students, employees, attendees) to the system?
**A:** In your personal workspace, navigate to the **Members / Students Directory** tab and click **"+ Add New Member"** to enter details individually, or use the **"Bulk Import"** button to upload a CSV spreadsheet with hundreds of records in one click.

### Q5: How do I record daily attendance?
**A:** Go to the **Smart Attendance** tab, select your branch/campus, class/department, section/batch, and date. You can click **P** (Present), **A** (Absent), **L** (Late), or **Lv** (Leave) next to each member's name, or use **"Mark All Present"** for instant bulk marking. Click **"Save & Sync Attendance"** to synchronize to your private Firebase cloud.

### Q6: Can past attendance records be modified or locked?
**A:** Yes. You can edit past attendance records on any unlocked date. To safeguard records against accidental modification, you can toggle the **"Lock Date"** security switch for any specific date.

### Q7: What does "Low Attendance Defaulter" mean?
**A:** A defaulter is any member whose cumulative attendance percentage falls below your configured minimum threshold (default: 75%). The system automatically highlights these members with red warning badges on the dashboard and in exported reports.

### Q8: What export formats are supported?
**A:** You can export records and reports in four formats:
1. **PDF**: Formatted official reports with the SkillSum logo, institution title, and statistics.
2. **Microsoft Excel (.xlsx)**: Full data workbooks.
3. **CSV**: Standard comma-separated text files.
4. **Print**: Direct browser print preview formatted for physical paper output.

### Q9: Can I manage my own members, branches, and classes?
**A:** Yes! In your private workspace, you have full ownership to add, edit, or delete member records, branches, classes, and batches whenever needed.

### Q10: Are there different user roles like Admin, Super Admin, or Teacher?
**A:** No. SkillSum Attendance Management System operates on a pure **Single-User Architecture**. There are no role restrictions, approval hierarchies, or role gates. Every authenticated person enjoys equal, unrestricted access to all dashboard features within their own private cloud workspace.

### Q11: What happens when a new user creates an account?
**A:** Registration is 100% free with immediate access. When a user registers using their Gmail or email address, their account is instantly activated and provisioned with an isolated private cloud workspace tied to their unique Firebase UID. No administrator approval, invitation code, or payment is required.

### Q12: How does Leave Management integrate with Attendance?
**A:** When an approved leave record is added in the **Leaves & Holidays** section, that member's status automatically resolves to `leave` during attendance calculations. Approved leaves are distinguished from unexcused absences.

### Q13: Does the application work without an internet connection?
**A:** Yes. The application implements service worker caching and local database state caching. If the network drops, you can continue viewing records and marking attendance offline. All changes sync with Firebase Realtime Database once connectivity is restored.

### Q14: How is member data protected against cyber threats?
**A:** 
1. Strict Firebase cloud security rules prevent unauthenticated access (`HTTP 401 Unauthorized` enforced).
2. Dynamic inputs are sanitized using HTML entity escaping (`SkillSumUtils.escapeHTML`) to prevent Stored and Reflected XSS.
3. UID-based tenant rules isolate records under `users/$uid` so accounts cannot access or view another user's data.
4. Rate limiting protects backend endpoints against brute force and DDoS attacks.

### Q15: How do I back up and restore my data?
**A:** You can back up your entire workspace at any time by going to **Settings & Organization** and clicking **"Backup Database (JSON)"**. To restore or migrate data, click **"Restore Backup"** and choose your saved JSON file.

### Q16: How do I sign in with Google?
**A:** On `Login.html` or `Register.html`, click the **"Continue with Google"** button. The application uses Firebase Google OAuth popup mode (with automatic redirect fallback for embedded mobile webviews) and securely synchronizes your Google display name and profile picture.

### Q17: Can different users see each other's students or attendance data?
**A:** Never. All data is scoped strictly to your authenticated Firebase Authentication UID (`users/${uid}`). Two users logging in from different Gmail accounts see only their own respective organizations, students, classes, and records.

### Q18: How do I change the organization terminology (e.g., from School to Company)?
**A:** Open the **Organization Profile** settings, select your organization type (e.g., School, College, Coaching, Company, Factory, or Office), and click Save. The system immediately adjusts terminology across all tabs (e.g. changing "Students" to "Employees" and "Classes" to "Departments").

### Q19: What should I do if I forget my password?
**A:** On `Login.html`, click **"Forgot password?"**, enter your registered email address, and click Send. A branded password reset link from Firebase Authentication will be dispatched to your inbox.

### Q20: How can I contact SkillSum Innovations for technical support or custom features?
**A:** 
- **Website**: [https://skillsum.in](https://skillsum.in)
- **Instagram**: [https://instagram.com/skillsum.inn](https://instagram.com/skillsum.inn)
- **YouTube**: [https://youtube.com/@skillsum-in](https://youtube.com/@skillsum-in)
- **Email Support**: `info@skillsum.in` / `security@skillsum.in`

---

*SkillSum Attendance Management System &bull; Innovate. Build. Grow. &bull; &copy; SkillSum Innovations.*
