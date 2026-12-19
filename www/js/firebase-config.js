/**
 * SkillSum Innovations - Attendance Management System
 * Firebase Integration, Security, and Backwards-Compatible Storage Service
 */

const SkillSumDB = (function() {
  // Existing Firebase Realtime Database Project Configuration
  const defaultFirebaseConfig = {
    apiKey: "AIzaSyCCr4oeqoUb-343RgchKbfQllT5aFGhI4M",
    authDomain: "attendance-aaditech.firebaseapp.com",
    databaseURL: "https://attendance-aaditech-default-rtdb.firebaseio.com",
    projectId: "attendance-aaditech",
    storageBucket: "attendance-aaditech.firebasestorage.app",
    messagingSenderId: "784396610079",
    appId: "1:784396610079:web:51aa4ba500d41bc6e6c32a",
    measurementId: "G-CHP37HGJ7S"
  };

  // Support custom configuration overrides saved by user in Settings
  const customConfig = (typeof localStorage !== 'undefined') ? localStorage.getItem('skillsum_custom_firebase_config') : null;
  const activeConfig = customConfig ? JSON.parse(customConfig) : defaultFirebaseConfig;

  let app, auth, database, googleProvider;
  let isFirebaseAvailable = false;

  try {
    if (typeof firebase !== 'undefined') {
      if (!firebase.apps.length) {
        app = firebase.initializeApp(activeConfig);
      } else {
        app = firebase.app();
      }
      auth = firebase.auth();
      database = firebase.database();
      googleProvider = new firebase.auth.GoogleAuthProvider();
            isFirebaseAvailable = true;
      console.log('[SkillSum AMS] Firebase initialized successfully');
    } else {
      console.warn('[SkillSum AMS] Firebase library not detected; running in Local Offline Mode');
    }
  } catch (err) {
    console.error('[SkillSum AMS] Firebase initialization error:', err);
    isFirebaseAvailable = false;
  }

  // Offline Synchronization Queue & User-Isolated Storage
  // Firebase Realtime Database keys cannot contain . # $ / [ ] and cannot be empty.
  function isValidDbKey(key) {
    const k = String(key === undefined || key === null ? '' : key);
    return k.length > 0 && k.length <= 768 && !/[.#$/\[\]]/.test(k);
  }

  function getStorageKey(uid) {
    if (!uid) return 'skillsum_local_state_active';
    const safeUid = String(uid).replace(/[^a-zA-Z0-9_-]/g, '_');
    return `skillsum_local_state_${safeUid}`;
  }

  function getQueueKey(uid) {
    if (!uid) return 'skillsum_sync_queue_active';
    const safeUid = String(uid).replace(/[^a-zA-Z0-9_-]/g, '_');
    return `skillsum_sync_queue_${safeUid}`;
  }

  function getLocalState(uid) {
    try {
      const key = getStorageKey(uid);
      const data = localStorage.getItem(key);
      if (data) return JSON.parse(data);
      // Fallback for legacy standalone single-user cache if uid is guest/default
      if (!uid || uid === 'guest' || uid === 'local_device') {
        const legacy = localStorage.getItem('skillsum_local_state');
        return legacy ? JSON.parse(legacy) : null;
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  function saveLocalState(uid, state) {
    try {
      const key = getStorageKey(uid);
      localStorage.setItem(key, JSON.stringify(state));
    } catch (e) {
      console.error('[SkillSum AMS] Failed to write local cache:', e);
    }
  }

  function queueOfflineChange(uid, type, payload) {
    try {
      const qKey = getQueueKey(uid);
      const queue = JSON.parse(localStorage.getItem(qKey) || '[]');
      queue.push({ type, payload, timestamp: Date.now() });
      localStorage.setItem(qKey, JSON.stringify(queue));
    } catch (e) {
      console.error('[SkillSum AMS] Queue push error:', e);
    }
  }

  /**
   * Migrate and normalize legacy records to modern enterprise format
   */
  function normalizeData(raw) {
    const data = raw || {};

    const branches = Array.isArray(data.branches) && data.branches.length > 0 ? data.branches : [
      { id: 'br_main', name: 'Main Campus / Head Office', code: 'HQ', address: 'Central Facility', isDefault: true }
    ];

    const departments = Array.isArray(data.departments) && data.departments.length > 0 ? data.departments : [
      { id: 'dept_general', branchId: 'br_main', name: 'General Department', code: 'GEN' },
      { id: 'dept_tech', branchId: 'br_main', name: 'Information Technology', code: 'IT' },
      { id: 'dept_mgmt', branchId: 'br_main', name: 'Management Studies', code: 'MGMT' }
    ];

    const groups = Array.isArray(data.groups) && data.groups.length > 0 ? data.groups : [
      { id: 'grp_1', branchId: 'br_main', deptId: 'dept_general', name: 'Class 10-A', section: 'A', batch: '2026-A', shift: 'morning' },
      { id: 'grp_2', branchId: 'br_main', deptId: 'dept_tech', name: 'Class 12-B', section: 'B', batch: '2026-B', shift: 'morning' },
      { id: 'grp_3', branchId: 'br_main', deptId: 'dept_mgmt', name: 'Batch Alpha', section: '1', batch: '2026-M', shift: 'afternoon' }
    ];

    const shifts = Array.isArray(data.shifts) && data.shifts.length > 0 ? data.shifts : [
      { id: 'shift_morning', name: 'Morning Session / Shift', startTime: '09:00', endTime: '13:00' },
      { id: 'shift_afternoon', name: 'Afternoon Session / Shift', startTime: '14:00', endTime: '18:00' },
      { id: 'shift_general', name: 'General Shift / Full Day', startTime: '09:30', endTime: '17:30' }
    ];

    const students = Array.isArray(data.students) ? data.students.map((s, idx) => ({
      rollNo: String(s.rollNo || s.id || `MBR-${idx + 1}`),
      name: s.name || 'Unnamed Member',
      email: s.email || '',
      phone: s.phone || '',
      branchId: s.branchId || 'br_main',
      deptId: s.deptId || s.department || 'dept_general',
      classId: s.classId || s.class || (groups[0] && groups[0].name) || 'Class 10-A',
      section: s.section || 'A',
      batch: s.batch || '2026-A',
      shift: s.shift || 'morning',
      department: s.department || s.deptId || 'General Department',
      enrollmentDate: s.enrollmentDate || new Date().toISOString().split('T')[0],
      status: s.status || 'active',
      avatar: s.avatar || ''
    })) : [];

    const attendance = typeof data.attendance === 'object' && data.attendance !== null ? data.attendance : {};
    const leaves = Array.isArray(data.leaves) ? data.leaves : [];
    const holidays = Array.isArray(data.holidays) ? data.holidays : [
      { date: '2026-01-26', title: 'Republic Day', type: 'national' },
      { date: '2026-08-15', Independence: 'national', title: 'Independence Day', type: 'national' },
      { date: '2026-10-02', title: 'Gandhi Jayanti', type: 'national' }
    ];
    const auditLogs = Array.isArray(data.auditLogs) ? data.auditLogs : [];
    const lockedDates = typeof data.lockedDates === 'object' && data.lockedDates !== null ? data.lockedDates : {};
    const settings = {
      systemTitle: data.systemTitle || 'SkillSum Attendance Management System',
      instituteName: (data.settings && data.settings.instituteName) || 'SkillSum Innovations Organization',
      orgType: (data.settings && data.settings.orgType) || 'school',
      academicYear: (data.settings && data.settings.academicYear) || '2026-2027',
      lowAttendanceThreshold: (data.settings && data.settings.lowAttendanceThreshold) || 75,
      defaultSession: (data.settings && data.settings.defaultSession) || 'morning',
      ...(data.settings || {})
    };

    return {
      branches,
      departments,
      groups,
      shifts,
      students,
      attendance,
      leaves,
      holidays,
      auditLogs,
      lockedDates,
      settings,
      lastUpdated: data.lastUpdated || Date.now()
    };
  }

  return {
    isAvailable: () => isFirebaseAvailable,
    getAuth: () => auth,
    getDatabase: () => database,
    getGoogleProvider: () => googleProvider,
        normalizeData,

    /**
     * Load user data with user-isolated data ownership & seamless offline fallback
     */
    async loadUserData(uid) {
      const activeUid = uid;
      if (isFirebaseAvailable && database && uid && uid !== 'guest' && uid !== 'local_device') {
        try {
          const snapshot = await database.ref('users/' + uid).once('value');
          const remoteData = snapshot.val();
          if (remoteData) {
            const normalized = normalizeData(remoteData);
            saveLocalState(activeUid, normalized);
            return normalized;
          }
        } catch (err) {
          console.warn('[SkillSum AMS] Network read failed, falling back to user-isolated local cache:', err);
        }
      }
      const local = getLocalState(activeUid);
      if (local) {
        return normalizeData(local);
      }
      // If brand new user without previous data, initialize a clean private workspace
      const freshWorkspace = normalizeData({
        students: [],
        attendance: {},
        leaves: [],
        auditLogs: [{
          timestamp: new Date().toISOString(),
          action: 'WORKSPACE_INITIALIZED',
          user: activeUid,
          details: 'Personal workspace created'
        }]
      });
      saveLocalState(activeUid, freshWorkspace);
      return freshWorkspace;
    },

    /**
     * Save user data to Firebase and user-isolated LocalStorage
     */
    /**
     * Atomically save attendance records for a specific date to Firebase Realtime Database
     */
    async saveAttendanceDate(uid, dateKey, dayAttendanceMap, metadata = {}) {
      const activeUid = uid || 'guest';
      if (!dateKey) {
        return { success: false, error: 'Missing attendance date' };
      }

      // Merge with existing date records to preserve entries for other classes/branches
      let local = getLocalState(activeUid) || normalizeData({});
      if (!local.attendance) local.attendance = {};
      const existingDateRecords = local.attendance[dateKey] || {};
      const mergedDayMap = { ...existingDateRecords, ...(dayAttendanceMap || {}) };
      local.attendance[dateKey] = mergedDayMap;
      local.lastUpdated = Date.now();
      if (metadata.auditLog) {
        if (!local.auditLogs) local.auditLogs = [];
        local.auditLogs.unshift(metadata.auditLog);
        if (local.auditLogs.length > 200) local.auditLogs.pop();
      }
      saveLocalState(activeUid, local);

      const recordCount = Object.keys(mergedDayMap).length;
      const isAuthenticated = isFirebaseAvailable && database && auth && auth.currentUser && uid && uid === auth.currentUser.uid;

      if (isAuthenticated && navigator.onLine) {
        try {
          // Per-record multi-path update: two devices (or two staff members) saving
          // different members for the same day now merge instead of overwriting the
          // whole date node, so concurrent saves no longer lose records.
          const updates = {};
          let skipped = 0;
          Object.keys(mergedDayMap).forEach(rollNo => {
            if (!isValidDbKey(rollNo)) {
              skipped++;
              return;
            }
            updates[`attendance/${dateKey}/${rollNo}`] = mergedDayMap[rollNo];
          });
          if (skipped > 0) {
            console.warn(`[SkillSum AMS] ${skipped} attendance record(s) skipped: member ID cannot be used as a database key`);
          }
          if (Object.keys(updates).length > 0) {
            updates.lastUpdated = local.lastUpdated;
            await database.ref('users/' + uid).update(updates);
          }
          if (metadata.auditLog) {
            // Transaction so simultaneous audit writes append instead of wiping each other
            await database.ref(`users/${uid}/auditLogs`).transaction(current => {
              const list = Array.isArray(current) ? current : [];
              list.unshift(metadata.auditLog);
              return list.slice(0, 50);
            });
          }
          console.log(`[SkillSum AMS] Firebase persisted ${recordCount - skipped} record(s) for ${dateKey}`);
          return { success: true, synced: true, count: recordCount, records: mergedDayMap, skipped };
        } catch (err) {
          console.error('[SkillSum AMS] Firebase attendance write error:', err);
          // Queue the change so it is retried instead of silently staying on this device
          queueOfflineChange(activeUid, 'SAVE_ATTENDANCE_DATE', { dateKey, dayAttendanceMap: mergedDayMap, metadata });
          return { success: false, synced: false, queued: true, error: err.message, count: recordCount };
        }
      } else {
        if (isAuthenticated && !navigator.onLine) {
          queueOfflineChange(activeUid, 'SAVE_ATTENDANCE_DATE', { dateKey, dayAttendanceMap: mergedDayMap, metadata });
        }
        return { success: true, synced: false, offline: true, count: recordCount, records: mergedDayMap };
      }
    },

    /**
     * Load attendance records for a specific date from Firebase or local cache
     */
    async loadAttendanceDate(uid, dateKey) {
      const activeUid = uid || 'guest';
      if (!dateKey) return null;

      const isAuthenticated = isFirebaseAvailable && database && auth && auth.currentUser && uid && uid === auth.currentUser.uid;
      if (isAuthenticated && navigator.onLine) {
        try {
          const snapshot = await database.ref(`users/${uid}/attendance/${dateKey}`).once('value');
          const val = snapshot.val();
          if (val) {
            let local = getLocalState(activeUid) || normalizeData({});
            if (!local.attendance) local.attendance = {};
            local.attendance[dateKey] = val;
            saveLocalState(activeUid, local);
            return val;
          }
        } catch (err) {
          console.warn('[SkillSum AMS] Failed to fetch remote date attendance:', err);
        }
      }

      const local = getLocalState(activeUid);
      return local?.attendance?.[dateKey] || null;
    },

    async saveUserData(uid, data) {
      const activeUid = uid || 'guest';
      const normalized = normalizeData(data);
      normalized.lastUpdated = Date.now();
      saveLocalState(activeUid, normalized);

      // Only attempt remote Firebase write if authenticated with a real Firebase session
      const isAuthenticated = isFirebaseAvailable && database && auth && auth.currentUser && uid && uid === auth.currentUser.uid;

      if (isAuthenticated && navigator.onLine) {
        try {
          const updates = {
            branches: normalized.branches,
            departments: normalized.departments,
            groups: normalized.groups,
            shifts: normalized.shifts,
            students: normalized.students,
            systemTitle: normalized.settings.systemTitle,
            settings: normalized.settings,
            leaves: normalized.leaves,
            holidays: normalized.holidays,
            auditLogs: normalized.auditLogs.slice(-200),
            lockedDates: normalized.lockedDates,
            lastUpdated: normalized.lastUpdated
          };
          // Write attendance one date at a time: a date this device has never seen
          // (saved from another device) is no longer wiped by a settings save.
          Object.keys(normalized.attendance || {}).forEach(dateKey => {
            updates[`attendance/${dateKey}`] = normalized.attendance[dateKey];
          });
          await database.ref('users/' + uid).update(updates);
          return { success: true, synced: true };
        } catch (err) {
          console.error('[SkillSum AMS] Firebase write error, queued locally:', err);
          queueOfflineChange(activeUid, 'FULL_SYNC', normalized);
          return { success: true, synced: false, error: err.message };
        }
      } else {
        // Saved locally; queue if authenticated session exists but currently offline
        if (isAuthenticated && !navigator.onLine) {
          queueOfflineChange(activeUid, 'FULL_SYNC', normalized);
        }
        return { success: true, synced: false, offline: true };
      }
    },

    /**
     * Sync any queued offline changes when online
     */
    async flushOfflineQueue(uid) {
      const activeUid = uid || (auth && auth.currentUser && auth.currentUser.uid);
      if (!isFirebaseAvailable || !database || !auth || !auth.currentUser || !activeUid || activeUid !== auth.currentUser.uid || !navigator.onLine) return;
      const qKey = getQueueKey(activeUid);
      let queue = [];
      try {
        queue = JSON.parse(localStorage.getItem(qKey) || '[]');
      } catch (e) {
        queue = [];
      }
      if (!Array.isArray(queue) || queue.length === 0) return;

      console.log(`[SkillSum AMS] Syncing ${queue.length} offline operation(s) for user ${activeUid}...`);
      const remaining = [];

      for (const op of queue) {
        try {
          if (op.type === 'SAVE_ATTENDANCE_DATE' && op.payload && op.payload.dateKey) {
            // Replay per record, so a replay never overwrites what another device saved
            const updates = {};
            const records = op.payload.dayAttendanceMap || {};
            Object.keys(records).forEach(rollNo => {
              if (isValidDbKey(rollNo)) {
                updates[`attendance/${op.payload.dateKey}/${rollNo}`] = records[rollNo];
              }
            });
            if (Object.keys(updates).length > 0) {
              updates.lastUpdated = Date.now();
              await database.ref('users/' + activeUid).update(updates);
            }
          } else if (op.type === 'FULL_SYNC' && op.payload) {
            const snapshot = op.payload;
            const updates = { lastUpdated: snapshot.lastUpdated || Date.now() };
            ['branches', 'departments', 'groups', 'shifts', 'students', 'leaves', 'holidays', 'auditLogs', 'lockedDates', 'settings'].forEach(field => {
              if (snapshot[field] !== undefined) updates[field] = snapshot[field];
            });
            if (snapshot.settings && snapshot.settings.systemTitle) {
              updates.systemTitle = snapshot.settings.systemTitle;
            }
            // Attendance is replayed per date only; never a whole-tree overwrite
            Object.keys(snapshot.attendance || {}).forEach(dateKey => {
              updates[`attendance/${dateKey}`] = snapshot.attendance[dateKey];
            });
            await database.ref('users/' + activeUid).update(updates);
          }
        } catch (err) {
          console.error('[SkillSum AMS] Offline operation replay failed, keeping it queued:', err);
          remaining.push(op);
        }
      }

      try {
        if (remaining.length > 0) {
          localStorage.setItem(qKey, JSON.stringify(remaining));
          console.warn(`[SkillSum AMS] ${remaining.length} offline operation(s) still pending`);
        } else {
          localStorage.removeItem(qKey);
          console.log('[SkillSum AMS] Offline sync complete');
        }
      } catch (e) {
        console.error('[SkillSum AMS] Could not update offline queue:', e);
      }
    },

    /**
     * Backup whole database to JSON
     */
    createBackup(data) {
      const payload = JSON.stringify(data, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SkillSum_AMS_Backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = SkillSumDB;
}
