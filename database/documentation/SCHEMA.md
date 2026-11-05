# SkillSum Attendance Management System — Realtime Database Schema Documentation

**SkillSum Innovations**  
*Website: https://skillsum.in | Tagline: Innovate. Build. Grow.*

---

## 1. Database Root Architecture

```text
root/
├── users/
│   └── $uid/                           # Keyed by Firebase Auth UID
│       ├── students/                   # Array/Map of Student Records
│       │   └── [index]:
│       │       ├── rollNo: string      # Unique ID (e.g., "ST-1001")
│       │       ├── name: string        # Full name
│       │       ├── email: string       # Student contact email
│       │       ├── phone: string       # Contact number
│       │       ├── classId: string     # Class/Grade (e.g., "Class 10-A")
│       │       ├── batch: string       # Cohort (e.g., "2026-A")
│       │       ├── department: string  # Stream/Department
│       │       ├── enrollmentDate: str # ISO YYYY-MM-DD
│       │       └── status: string      # "active" | "inactive"
│       │
│       ├── attendance/                 # Date-keyed attendance registers
│       │   └── $dateKey (YYYY-MM-DD):
│       │       └── $rollNo:
│       │           ├── morning: string     # "present"|"absent"|"late"|"halfday"|"leave"
│       │           ├── morningTime: string # e.g. "09:05 AM"
│       │           ├── evening: string     # "present"|"absent"|"late"|"halfday"|"leave"
│       │           └── eveningTime: string # e.g. "03:15 PM"
│       │
│       ├── leaves/                     # Student leave requests
│       │   └── [index]:
│       │       ├── id: string          # Unique leave ID ("LV-...")
│       │       ├── studentRoll: string # Foreign key -> student.rollNo
│       │       ├── startDate: string   # YYYY-MM-DD
│       │       ├── endDate: string     # YYYY-MM-DD
│       │       ├── reason: string      # Free text reason
│       │       ├── status: string      # "pending" | "approved" | "rejected"
│       │       └── appliedAt: string   # ISO timestamp
│       │
│       ├── holidays/                   # Institutional calendar breaks
│       │   └── [index]:
│       │       ├── title: string       # Event name
│       │       ├── date: string        # YYYY-MM-DD
│       │       └── type: string        # "national" | "institutional" | "festival"
│       │
│       ├── auditLogs/                  # Chronological activity logs (max 200)
│       │   └── [index]:
│       │       ├── timestamp: string   # ISO timestamp
│       │       ├── action: string      # Action description
│       │       ├── user: string        # Acting operator email
│       │       └── details: string     # Operation details
│       │
│       ├── lockedDates/                # Lock approval ledger
│       │   └── $dateKey (YYYY-MM-DD):
│       │       ├── locked: boolean     # true if locked
│       │       ├── lockedBy: string    # Admin email
│       │       └── lockedAt: string    # ISO timestamp
│       │
│       ├── settings/                   # Administrative rules & profile
│       │   ├── systemTitle: string     # "SkillSum Attendance Management System"
│       │   ├── instituteName: string   # e.g. "SkillSum Innovations Academy"
│       │   ├── academicYear: string    # e.g. "2026-2027"
│       │   ├── lowAttendanceThreshold: number # default 75
│       │   └── defaultSession: string  # "morning"
│       │
│       └── lastUpdated: number         # Epoch millisecond timestamp
│
└── organization/                       # Multi-tenant root (Phase 3 provision)
    └── $orgId/
        └── ...
```

---

## 2. Indexing Strategy

In `database/firebase.rules.json`:
- `.indexOn: ["rollNo", "name", "classId"]` on `students`
- `.indexOn: [".value"]` on `attendance`

This ensures that searches across 10,000+ student records do not cause full client-side scans.

