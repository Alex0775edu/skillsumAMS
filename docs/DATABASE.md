# SkillSum Attendance Management System — Database Architecture & Tenancy Model

**SkillSum Innovations**  
*Website: https://skillsum.in | Tagline: Innovate. Build. Grow.*

---

## 1. Current Tenancy Model (Single-Tenant User Anchor)

The database schema inherited from the baseline architecture anchors each institution's dataset to the administrator's Firebase UID:
`root/users/${uid}`

### Data Partitioning:
- **Isolation**: Firebase security rules restrict `$uid` access to `auth.uid === $uid`. Therefore, User A cannot read or write User B's records.
- **Data Encapsulation**: Student lists, attendance registers, holiday calendars, and audit logs are scoped under the user's root node.

---

## 2. Multi-Institution SaaS Model (Phase 3 Evolution)

For institutional teamwork where multiple teachers and administrators belong to a shared institution, data will transition to an institutional tenancy model:

```text
root/
├── institutions/
│   └── $institutionId/
│       ├── profile/
│       ├── students/
│       ├── attendance/
│       └── settings/
└── users/
    └── $uid/
        ├── institutionId: "$institutionId"
        └── role: "teacher" | "admin" | "super_admin"
```

This guarantees seamless cross-staff collaboration with cryptographically enforced institutional boundaries.

