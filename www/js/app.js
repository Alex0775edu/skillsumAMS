/**
 * SkillSum Innovations - Attendance Management System
 * Core Application Controller, UI Engine & RBAC State Machine
 */

const SkillSumApp = (function() {
  // Application State
  const state = {
    currentUser: null,
    userRole: 'user', // Single-User Architecture
    userStatus: 'approved',
    userProfile: null,
    institutionId: 'inst_main',
    assignedClasses: [],
    branches: [
      { id: 'br_main', name: 'Main Campus / Head Office', code: 'HQ', address: 'Central Facility', isDefault: true }
    ],
    departments: [
      { id: 'dept_general', branchId: 'br_main', name: 'General Department', code: 'GEN' },
      { id: 'dept_tech', branchId: 'br_main', name: 'Information Technology', code: 'IT' },
      { id: 'dept_mgmt', branchId: 'br_main', name: 'Management Studies', code: 'MGMT' }
    ],
    groups: [
      { id: 'grp_1', branchId: 'br_main', deptId: 'dept_general', name: 'Class 10-A', section: 'A', batch: '2026-A', shift: 'morning' },
      { id: 'grp_2', branchId: 'br_main', deptId: 'dept_tech', name: 'Class 12-B', section: 'B', batch: '2026-B', shift: 'morning' },
      { id: 'grp_3', branchId: 'br_main', deptId: 'dept_mgmt', name: 'Batch Alpha', section: '1', batch: '2026-M', shift: 'afternoon' }
    ],
    shifts: [
      { id: 'shift_morning', name: 'Morning Session / Shift', startTime: '09:00', endTime: '13:00' },
      { id: 'shift_afternoon', name: 'Afternoon Session / Shift', startTime: '14:00', endTime: '18:00' },
      { id: 'shift_general', name: 'General Shift / Full Day', startTime: '09:30', endTime: '17:30' }
    ],
    students: [],
    attendance: {},
    leaves: [],
    holidays: [],
    auditLogs: [],
    lockedDates: {},
    settings: {
      systemTitle: 'SkillSum Attendance Management System',
      instituteName: 'SkillSum Innovations Organization',
      orgType: 'school', // 'school' | 'college' | 'coaching' | 'institute' | 'company' | 'factory' | 'other'
      academicYear: '2026-2027',
      lowAttendanceThreshold: 75,
      defaultSession: 'morning'
    },
    activeView: 'dashboard',
    theme: localStorage.getItem('skillsum_theme') || 'light',
    chartInstances: {},
    pagination: {
      studentsPage: 1,
      studentsPerPage: 10
    }
  };

  // DOM Elements cache
  let dom = {};

  // Security: HTML entity encoding to prevent stored & DOM-based XSS
  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function init() {
    cacheDom();
    applyTheme(state.theme);
    bindEvents();
    initPWA();
    initDefaultDates();
    initAuthListeners();

    // Load data from offline cache first for instant render
    const cached = SkillSumDB.loadUserData(null);
    if (cached) {
      applyLoadedData(cached);
    }

    renderAllViews();
    updateConnectionStatus();
  }

  function cacheDom() {
    dom = {
      appContainer: document.getElementById('app-container'),
      sidebar: document.getElementById('app-sidebar'),
      sidebarBackdrop: document.getElementById('sidebar-backdrop'),
      sidebarCollapseBtn: document.getElementById('sidebar-collapse-btn'),
      mobileMenuBtn: document.getElementById('mobile-menu-btn'),
      closeSidebarBtn: document.getElementById('sidebar-close-btn'),
      themeToggleBtn: document.getElementById('theme-toggle-btn'),
      connectionStatus: document.getElementById('connection-status-pill'),
      globalSearchInput: document.getElementById('global-search'),
      navLinks: document.querySelectorAll('.nav-link[data-view]'),
      views: document.querySelectorAll('.view-section'),
      // Header profile
      userAvatar: document.getElementById('header-user-avatar'),
      userName: document.getElementById('header-user-name'),
      userRoleBadge: document.getElementById('header-user-role'),
      // Modals
      loginModal: document.getElementById('login-modal'),
      studentModal: document.getElementById('student-modal'),
      importModal: document.getElementById('import-modal'),
      leaveModal: document.getElementById('leave-modal'),
      holidayModal: document.getElementById('holiday-modal'),
      profileModal: document.getElementById('student-profile-modal'),
      settingsModal: document.getElementById('settings-modal'),
      notificationDrawer: document.getElementById('notification-drawer'),
      // Toast container
      toastContainer: document.getElementById('toast-container'),
      // Attendance inputs
      attDateInput: document.getElementById('att-date-picker'),
      attTimeInput: document.getElementById('att-time-picker'),
      attSessionSelect: document.getElementById('att-session-select'),
      attClassFilter: document.getElementById('att-class-filter')
    };
  }

  function getLocalDateString(d = new Date()) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function bindEvents() {
    // Theme toggle
    if (dom.themeToggleBtn) {
      dom.themeToggleBtn.addEventListener('click', toggleTheme);
    }

    // Sidebar Desktop Collapse & Mobile Drawer
    if (dom.sidebarCollapseBtn) {
      dom.sidebarCollapseBtn.addEventListener('click', () => {
        document.body.classList.toggle('sidebar-collapsed');
      });
    }
    if (dom.mobileMenuBtn) {
      dom.mobileMenuBtn.addEventListener('click', () => {
        if (dom.sidebar) dom.sidebar.classList.add('mobile-open');
        document.body.classList.add('sidebar-open');
      });
    }
    if (dom.closeSidebarBtn) {
      dom.closeSidebarBtn.addEventListener('click', () => {
        if (dom.sidebar) dom.sidebar.classList.remove('mobile-open');
        document.body.classList.remove('sidebar-open');
      });
    }
    if (dom.sidebarBackdrop) {
      dom.sidebarBackdrop.addEventListener('click', () => {
        if (dom.sidebar) dom.sidebar.classList.remove('mobile-open');
        document.body.classList.remove('sidebar-open');
      });
    }

    // Navigation Links
    dom.navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetView = link.getAttribute('data-view');
        switchView(targetView);
        if (window.innerWidth <= 768) {
          if (dom.sidebar) dom.sidebar.classList.remove('mobile-open');
          document.body.classList.remove('sidebar-open');
        }
      });
    });

    // Online / Offline Listeners
    window.addEventListener('online', () => {
      updateConnectionStatus();
      showToast('Back online! Syncing records...', 'success');
      if (state.currentUser) {
        SkillSumDB.flushOfflineQueue(state.currentUser.uid);
      }
    });
    window.addEventListener('offline', () => {
      updateConnectionStatus();
      showToast('Working in Offline Mode. Changes queued locally.', 'warning');
    });

    // Global Search
    if (dom.globalSearchInput) {
      dom.globalSearchInput.addEventListener('input', (e) => {
        handleGlobalSearch(e.target.value);
      });
    }

    // Attendance Date change
    if (dom.attDateInput) {
      dom.attDateInput.addEventListener('change', () => {
        renderAttendanceView();
        updateLockStatusIndicator();
      });
    }
    if (dom.attClassFilter) {
      dom.attClassFilter.addEventListener('change', () => {
        renderAttendanceView();
      });
    }
    if (dom.attBranchFilter) {
      dom.attBranchFilter.addEventListener('change', () => {
        renderAttendanceView();
      });
    }
    if (dom.studFilterBranch) {
      dom.studFilterBranch.addEventListener('change', () => {
        renderStudentsView();
      });
    }
    if (dom.repBranchFilter) {
      dom.repBranchFilter.addEventListener('change', () => {
        generateAndDisplayReport();
      });
    }
    if (dom.repMemberSearch) {
      dom.repMemberSearch.addEventListener('input', debounce(() => {
        generateAndDisplayReport();
      }, 250));
    }
    if (dom.attSessionSelect) {
      dom.attSessionSelect.addEventListener('change', () => {
        renderAttendanceView();
      });
    }
  }

  function initDefaultDates() {
    const now = new Date();
    const today = getLocalDateString(now);
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (dom.attDateInput) dom.attDateInput.value = today;
    if (dom.attTimeInput) dom.attTimeInput.value = time;

    const repStart = document.getElementById('rep-start-date');
    const repEnd = document.getElementById('rep-end-date');
    const repType = document.getElementById('rep-type-select')?.value || 'daily';

    if (repEnd) repEnd.value = today;
    if (repStart) {
      if (repType === 'daily') {
        repStart.value = today;
      } else if (repType === 'weekly') {
        const d = new Date(now);
        d.setDate(d.getDate() - 6);
        repStart.value = getLocalDateString(d);
      } else if (repType === 'monthly') {
        const d = new Date(now);
        d.setDate(d.getDate() - 29);
        repStart.value = getLocalDateString(d);
      } else {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        repStart.value = getLocalDateString(firstDay);
      }
    }
  }

  function onReportTypeChanged() {
    const repType = document.getElementById('rep-type-select')?.value || 'daily';
    const repStart = document.getElementById('rep-start-date');
    const repEnd = document.getElementById('rep-end-date');
    const now = new Date();
    const today = getLocalDateString(now);

    if (repEnd) repEnd.value = today;
    if (repStart) {
      if (repType === 'daily') {
        repStart.value = (dom.attDateInput && dom.attDateInput.value) || today;
        if (repEnd) repEnd.value = repStart.value;
      } else if (repType === 'weekly') {
        const d = new Date(now);
        d.setDate(d.getDate() - 6);
        repStart.value = getLocalDateString(d);
      } else if (repType === 'monthly') {
        const d = new Date(now);
        d.setDate(d.getDate() - 29);
        repStart.value = getLocalDateString(d);
      } else {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        repStart.value = getLocalDateString(firstDay);
      }
    }
    generateAndDisplayReport();
  }

  // =========================================================================
  // Theme & Navigation
  // =========================================================================
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('skillsum_theme', theme);
    if (dom.themeToggleBtn) {
      dom.themeToggleBtn.innerHTML = theme === 'dark'
        ? '<i class="fas fa-sun"></i>'
        : '<i class="fas fa-moon"></i>';
    }
    // Redraw charts if view is dashboard
    if (state.activeView === 'dashboard') {
      setTimeout(renderDashboardCharts, 100);
    }
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  }

  function switchView(viewName) {
    state.activeView = viewName;
    dom.views.forEach(v => {
      v.classList.remove('active');
      if (v.id === `view-${viewName}`) {
        v.classList.add('active');
      }
    });

    dom.navLinks.forEach(link => {
      if (link.getAttribute('data-view') === viewName) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // View specific activations
    if (viewName === 'dashboard') {
      updateDashboardStats();
      renderDashboardCharts();
    } else if (viewName === 'attendance') {
      renderAttendanceView();
      updateLockStatusIndicator();
    } else if (viewName === 'students') {
      renderStudentsView();
    } else if (viewName === 'reports') {
      renderReportsView();
    } else if (viewName === 'calendar') {
      renderCalendarView();
    } else if (viewName === 'leaves') {
      renderLeavesAndHolidaysView();
    } else if (viewName === 'settings') {
      renderSettingsView();
    } else if (viewName === 'profile') {
      renderProfileView();
    } else if (viewName === 'about') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (viewName === 'how-to-use') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (typeof SkillSumDocs !== 'undefined') {
        SkillSumDocs.filterDocsCategory('all');
      }
    }
  }

  // =========================================================================
  // Authentication & RBAC
  // =========================================================================
  function checkPendingApprovalGate() {
    // Obsolete: All accounts enjoy immediate full self-service access
    const pendingScreen = document.getElementById('pending-approval-screen');
    if (pendingScreen) pendingScreen.style.display = 'none';
    return false;
  }


  // =========================================================================
  // Universal Organization Support & Vocabulary Adaptation Engine
  // =========================================================================
  function getActiveVocabulary() {
    const orgType = (state.settings && state.settings.orgType) || 'school';
    if (typeof SkillSumUtils !== 'undefined' && SkillSumUtils.getOrgVocabulary) {
      return SkillSumUtils.getOrgVocabulary(orgType);
    }
    return {
      member: 'Student', members: 'Students', staff: 'Teacher', staffs: 'Teachers',
      group: 'Class', groups: 'Classes', subGroup: 'Section', subGroups: 'Sections',
      branch: 'Branch', branches: 'Branches', identifier: 'Roll No', session: 'Session'
    };
  }

  function applyOrgVocabulary() {
    const v = getActiveVocabulary();
    const orgType = (state.settings && state.settings.orgType) || 'school';

    // 1. Sidebar items
    const navMembersLabel = document.getElementById('nav-members-label');
    if (navMembersLabel) navMembersLabel.textContent = `${v.members} Directory`;
    const navMembersIcon = document.getElementById('nav-members-icon');
    if (navMembersIcon) navMembersIcon.className = `fas ${v.icon || 'fa-users'}`;

    // 2. Dashboard widgets
    const lblTotal = document.getElementById('stat-label-total-members');
    if (lblTotal) lblTotal.textContent = `Total ${v.members}`;
    const lblPresent = document.getElementById('stat-label-present-today');
    if (lblPresent) lblPresent.textContent = 'Present Today';

    // 3. Member Directory View
    const dirTitle = document.getElementById('members-view-title');
    if (dirTitle) dirTitle.textContent = `${v.members} Directory`;
    const dirSub = document.getElementById('members-view-subtitle');
    if (dirSub) dirSub.textContent = `Complete ${v.member.toLowerCase()} lifecycle management, branch assignments, and batch records.`;
    const btnAddMember = document.getElementById('btn-add-member-label');
    if (btnAddMember) btnAddMember.textContent = `Add ${v.member}`;

    // 4. Directory Table Headers
    const thRoll = document.getElementById('th-member-roll');
    if (thRoll) thRoll.textContent = v.identifier;
    const thName = document.getElementById('th-member-name');
    if (thName) thName.textContent = v.member;
    const thClass = document.getElementById('th-member-class');
    if (thClass) thClass.textContent = v.group;
    const thBatch = document.getElementById('th-member-batch');
    if (thBatch) thBatch.textContent = v.subGroup;

    // 5. Attendance Console
    const thAttRoll = document.getElementById('th-att-roll');
    if (thAttRoll) thAttRoll.textContent = v.identifier;
    const thAttName = document.getElementById('th-att-name');
    if (thAttName) thAttName.textContent = `${v.member} Details`;
    const lblAttClass = document.getElementById('label-att-class');
    if (lblAttClass) lblAttClass.textContent = `${v.group} / ${v.subGroup}`;

    // 6. Add/Edit Member Modal
    const modalTitle = document.getElementById('student-modal-title');
    if (modalTitle) modalTitle.textContent = `Add New ${v.member}`;
    const lblModalRoll = document.getElementById('label-modal-roll');
    if (lblModalRoll) lblModalRoll.textContent = `${v.identifier} *`;
    const lblModalClass = document.getElementById('label-modal-class');
    if (lblModalClass) lblModalClass.textContent = `${v.group} / Grade`;
    const lblModalBatch = document.getElementById('label-modal-batch');
    if (lblModalBatch) lblModalBatch.textContent = `${v.subGroup} / Batch`;
    const btnSaveMember = document.getElementById('btn-save-member');
    if (btnSaveMember) btnSaveMember.textContent = `Save ${v.member}`;

    // 7. Settings Selector sync
    const selOrg = document.getElementById('settings-org-type');
    if (selOrg && selOrg.value !== orgType) {
      selOrg.value = orgType;
    }
  }

  function handleOrgTypeChange(newOrgType) {
    if (!newOrgType) return;
    state.settings.orgType = newOrgType;
    applyOrgVocabulary();
    populateClassDropdowns();
    commitState('ORG_TYPE_CHANGED', `Changed organization profile to ${newOrgType}`);
    const v = getActiveVocabulary();
    showToast(`Organization profile adapted to ${v.name}!`, 'success');
    renderAllViews();
  }

  function initAuthListeners() {
    const auth = SkillSumDB.getAuth();
    if (auth) {
      auth.onAuthStateChanged(async (user) => {
        if (user) {
          state.currentUser = user;

          // Reload auth user token if displayName is missing to sync newly registered profile
          if (!user.displayName && typeof user.reload === 'function') {
            try {
              await user.reload();
              if (auth.currentUser) {
                user = auth.currentUser;
                state.currentUser = user;
              }
            } catch (e) {}
          }

          let claims = null;
          if (typeof SkillSumAuth !== 'undefined' && SkillSumAuth.fetchUserClaims) {
            claims = await SkillSumAuth.fetchUserClaims(user);
          }

          let dbUser = null;
          try {
            const db = SkillSumDB.getDatabase();
            if (db) {
              // Read specific profile node first, fallback to root node
              const profSnap = await db.ref(`users/${user.uid}/profile`).once('value');
              dbUser = profSnap.val();
              if (!dbUser) {
                const rootSnap = await db.ref(`users/${user.uid}`).once('value');
                const rootVal = rootSnap.val();
                if (rootVal) {
                  dbUser = rootVal.profile || rootVal;
                }
              }
            }
          } catch (e) {
            console.warn('[SkillSum Auth] Remote user lookup note:', e.message);
          }

          // Register or synchronize personal profile
          if (!dbUser && typeof SkillSumAuth !== 'undefined') {
            dbUser = SkillSumAuth.createUserProfile(user);
          } else if (dbUser && user.displayName && dbUser.displayName !== user.displayName) {
            dbUser.displayName = user.displayName;
            if (typeof SkillSumAuth !== 'undefined') {
              SkillSumAuth.createUserProfile(user);
            }
          }

          state.userProfile = dbUser;
          state.userRole = 'user';
          state.userStatus = 'approved';
          state.institutionId = (dbUser && dbUser.institutionId) || 'inst_personal';
          state.assignedClasses = (dbUser && dbUser.assignedClasses) || [];

          updateHeaderProfile();
          closeModal('login-modal');

          // Immediate seamless loading of user-specific private workspace
          const displayNameResolved = (typeof SkillSumAuth !== 'undefined' && SkillSumAuth.getResolvedDisplayName)
            ? SkillSumAuth.getResolvedDisplayName(user, dbUser)
            : (user.displayName || user.email);
          showToast(`Welcome back, ${displayNameResolved}!`, 'success');
          const remoteData = await SkillSumDB.loadUserData(user.uid);
          applyLoadedData(remoteData);
          renderAllViews();

          if (typeof SkillSumOnboarding !== 'undefined') {
            SkillSumOnboarding.checkFirstLogin(user, state.userRole);
          }
        } else {
          state.currentUser = null;
          state.userRole = null;
          state.userStatus = null;
          state.userProfile = null;
          if (typeof window !== 'undefined' && window.location) {
            window.location.href = 'Login.html';
          }
        }
      });
    } else {
      state.currentUser = null;
      state.userRole = null;
      state.userStatus = null;
      if (typeof window !== 'undefined' && window.location) {
        window.location.href = 'Login.html';
      }
    }
  }

  function updateHeaderProfile() {
    const user = state.currentUser || (SkillSumDB.getAuth() ? SkillSumDB.getAuth().currentUser : null);
    const profile = state.userProfile;
    const resolvedName = (typeof SkillSumAuth !== 'undefined' && SkillSumAuth.getResolvedDisplayName)
      ? SkillSumAuth.getResolvedDisplayName(user, profile)
      : (user ? (user.displayName || user.email) : '');

    if (dom.userAvatar) {
      const photoURL = (profile && profile.photoURL) || (user && user.photoURL);
      if (photoURL && (photoURL.startsWith('http') || photoURL.startsWith('data:image/'))) {
        dom.userAvatar.innerHTML = '<img src="' + escapeHTML(photoURL) + '" alt="Avatar" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">';
        dom.userAvatar.style.background = 'transparent';
      } else {
        const initials = getUserInitials(resolvedName || (user ? user.email : 'U'));
        dom.userAvatar.textContent = initials;
        dom.userAvatar.style.background = 'var(--primary-700, #047857)';
        dom.userAvatar.style.color = '#ffffff';
      }
    }
    if (dom.userName) {
      dom.userName.textContent = resolvedName || (user ? user.email : 'User');
    }
    if (dom.userRoleBadge) {
      dom.userRoleBadge.textContent = 'Personal Workspace';
      dom.userRoleBadge.style.background = '';
    }
  }

  async function loginWithEmail(email, password) {
    const auth = SkillSumDB.getAuth();
    if (!auth) {
      showToast('Firebase Auth not available. Using local offline mode.', 'warning');
      closeModal('login-modal');
      return;
    }
    try {
      await auth.signInWithEmailAndPassword(email, password);
    } catch (err) {
      showToast('Sign-in Error: ' + err.message, 'error');
    }
  }

  async function signupWithEmail(email, password) {
    const auth = SkillSumDB.getAuth();
    if (!auth) {
      showToast('Firebase Auth not available.', 'error');
      return;
    }
    try {
      await auth.createUserWithEmailAndPassword(email, password);
      showToast('Account created successfully!', 'success');
    } catch (err) {
      showToast('Sign-up Error: ' + err.message, 'error');
    }
  }

  async function signInGoogle() {
    const auth = SkillSumDB.getAuth();
    const provider = SkillSumDB.getGoogleProvider();
    if (!auth || !provider) {
      showToast('Google Sign-in not configured. Using local mode.', 'warning');
      closeModal('login-modal');
      return;
    }
    try {
      await auth.signInWithPopup(provider);
    } catch (err) {
      showToast('Google Sign-in Error: ' + err.message, 'error');
    }
  }

  async function signInGoogle() {
    const auth = SkillSumDB.getAuth();
    const provider = SkillSumDB.getGoogleProvider();
    if (!auth || !provider) {
      showToast('Google Sign-in service unavailable.', 'error');
      return;
    }
    try {
      await auth.signInWithPopup(provider);
    } catch (err) {
      showToast('Google Sign-in Error: ' + err.message, 'error');
    }
  }

  async function signOut() {
    const auth = SkillSumDB.getAuth();
    if (auth) {
      try {
        await auth.signOut();
      } catch (e) {}
    }
    state.currentUser = null;
    state.userRole = 'user';
    state.userStatus = 'approved';
    state.userProfile = null;

    // Reset active in-memory dataset to protect user privacy
    state.students = [];
    state.attendance = {};
    state.leaves = [];
    state.auditLogs = [];
    state.lockedDates = {};

    closeModal('login-modal');
    if (typeof window !== 'undefined' && window.location) {
      window.location.href = 'Login.html';
    }
  }

  // =========================================================================
  // Data State Management
  // =========================================================================
  function applyLoadedData(data) {
    if (!data) return;
    if (Array.isArray(data.branches) && data.branches.length > 0) state.branches = data.branches;
    if (Array.isArray(data.departments) && data.departments.length > 0) state.departments = data.departments;
    if (Array.isArray(data.groups) && data.groups.length > 0) state.groups = data.groups;
    if (Array.isArray(data.shifts) && data.shifts.length > 0) state.shifts = data.shifts;
    if (Array.isArray(data.students)) state.students = data.students;
    if (data.attendance) state.attendance = data.attendance;
    if (Array.isArray(data.leaves)) state.leaves = data.leaves;
    if (Array.isArray(data.holidays)) state.holidays = data.holidays;
    if (Array.isArray(data.auditLogs)) state.auditLogs = data.auditLogs;
    if (data.lockedDates) state.lockedDates = data.lockedDates;
    if (data.settings) state.settings = { ...state.settings, ...data.settings };

    applyOrgVocabulary();
    populateBranchDropdowns();
    populateClassDropdowns();
    renderHierarchyManager();
  }

  async function commitState(actionName, details) {
    logAudit(actionName, details);
    const uid = state.currentUser ? state.currentUser.uid : 'local_device';
    const res = await SkillSumDB.saveUserData(uid, {
      branches: state.branches,
      departments: state.departments,
      groups: state.groups,
      shifts: state.shifts,
      students: state.students,
      attendance: state.attendance,
      leaves: state.leaves,
      holidays: state.holidays,
      auditLogs: state.auditLogs,
      lockedDates: state.lockedDates,
      settings: state.settings
    });
    return res;
  }

  function logAudit(action, details) {
    const entry = {
      timestamp: new Date().toISOString(),
      action,
      user: state.currentUser ? state.currentUser.email : 'Admin',
      details: details || ''
    };
    state.auditLogs.unshift(entry);
    if (state.auditLogs.length > 200) state.auditLogs.pop();
  }


  // =========================================================================
  // Hierarchy Management (Branches, Departments, Groups, Shifts)
  // =========================================================================

  function populateBranchDropdowns() {
    const attBranchFilter = document.getElementById('att-branch-filter');
    const studBranchSelect = document.getElementById('student-input-branch');

    const branchList = (state.branches && state.branches.length > 0)
      ? state.branches
      : [{ id: 'br_default', name: 'Main Campus', code: 'MAIN' }];

    const branchOptions = branchList.map(b => `<option value="${escapeHTML(b.name)}">${escapeHTML(b.name)}</option>`).join('');

    if (attBranchFilter) {
      const cur = attBranchFilter.value;
      attBranchFilter.innerHTML = `<option value="all">All Branches</option>${branchOptions}`;
      if (cur && Array.from(attBranchFilter.options).some(o => o.value === cur)) {
        attBranchFilter.value = cur;
      }
    }

    const repBranch = document.getElementById('rep-branch-filter');
    if (repBranch) {
      const cur = repBranch.value;
      repBranch.innerHTML = `<option value="all">All Branches</option>${branchOptions}`;
      if (cur && Array.from(repBranch.options).some(o => o.value === cur)) {
        repBranch.value = cur;
      }
    }

    const studBranch = document.getElementById('stud-filter-branch');
    if (studBranch) {
      const cur = studBranch.value;
      studBranch.innerHTML = `<option value="all">All Branches</option>${branchOptions}`;
      if (cur && Array.from(studBranch.options).some(o => o.value === cur)) {
        studBranch.value = cur;
      }
    }

    if (studBranchSelect) {
      const cur = studBranchSelect.value;
      studBranchSelect.innerHTML = branchOptions;
      if (cur && Array.from(studBranchSelect.options).some(o => o.value === cur)) {
        studBranchSelect.value = cur;
      }
    }
  }

  function saveInitialOrgSetup() {
    const orgName = document.getElementById('setup-org-name') ? document.getElementById('setup-org-name').value.trim() : '';
    const orgType = document.getElementById('setup-org-type') ? document.getElementById('setup-org-type').value : 'school';
    const primaryBranch = document.getElementById('setup-primary-branch') ? document.getElementById('setup-primary-branch').value.trim() : '';

    if (orgName) {
      state.settings.instituteName = orgName;
      const instNameEl = document.getElementById('settings-inst-name');
      if (instNameEl) instNameEl.value = orgName;
    }
    state.settings.orgType = orgType;
    if (primaryBranch && state.branches.length > 0) {
      state.branches[0].name = primaryBranch;
    }
    applyUniversalVocabulary(orgType);
    populateBranchDropdowns();
    populateClassDropdowns();
    renderHierarchyManager();
    renderBranchBreakdownSummary();
    commitState('INITIAL_ORG_SETUP', `Configured organization as ${orgType}: ${orgName || 'Workspace'}`);
    closeModal('org-setup-modal');
    showToast('Organization configured successfully!', 'success');
  }

  function renderHierarchyManager() {
    const container = document.getElementById('hierarchy-manager-container');
    if (!container) return;
    const v = getActiveVocabulary();

    const branchList = state.branches.map(b => `
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-md); margin-bottom: 8px;">
        <div>
          <strong>${escapeHTML(b.name)}</strong> <span class="badge" style="background: var(--navy-800); color: white; margin-left: 6px;">${escapeHTML(b.code || 'BR')}</span>
          <div style="font-size: 0.76rem; color: var(--text-muted);">${escapeHTML(b.address || 'Facility')} ${b.isDefault ? '&bull; <span style="color: var(--primary-600); font-weight: 600;">Default</span>' : ''}</div>
        </div>
        <div>
          ${!b.isDefault ? `<button class="btn btn-sm btn-outline-danger" onclick="SkillSumApp.deleteBranch('${escapeHTML(b.id)}')"><i class="fas fa-trash"></i></button>` : ''}
        </div>
      </div>
    `).join('');

    const groupList = state.groups.map(g => `
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-md); margin-bottom: 8px;">
        <div>
          <strong>${escapeHTML(g.name)}</strong>
          <div style="font-size: 0.76rem; color: var(--text-muted);">Section: ${escapeHTML(g.section || 'A')} &bull; Batch: ${escapeHTML(g.batch || '2026')} &bull; Shift: ${escapeHTML(g.shift || 'General')}</div>
        </div>
        <button class="btn btn-sm btn-outline-danger" onclick="SkillSumApp.deleteGroup('${escapeHTML(g.id)}')"><i class="fas fa-trash"></i></button>
      </div>
    `).join('');

    container.innerHTML = `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px;">
        <div style="background: var(--bg-main); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
            <h4 style="font-size: 0.95rem; font-weight: 700; color: var(--navy-900);"><i class="fas fa-code-branch" style="color: var(--primary-600);"></i> Branches / Campuses</h4>
            <button class="btn btn-sm btn-primary" onclick="SkillSumApp.promptAddBranch()"><i class="fas fa-plus"></i> Add</button>
          </div>
          <div>${branchList || '<div style="font-size: 0.82rem; color: var(--text-muted);">No branches configured.</div>'}</div>
        </div>

        <div style="background: var(--bg-main); padding: 16px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
            <h4 style="font-size: 0.95rem; font-weight: 700; color: var(--navy-900);"><i class="fas fa-layer-group" style="color: var(--primary-600);"></i> ${escapeHTML(v.groups)} / ${escapeHTML(v.subGroups)}</h4>
            <button class="btn btn-sm btn-primary" onclick="SkillSumApp.promptAddGroup()"><i class="fas fa-plus"></i> Add</button>
          </div>
          <div>${groupList || '<div style="font-size: 0.82rem; color: var(--text-muted);">No groups configured.</div>'}</div>
        </div>
      </div>
    `;
  }

  function promptAddBranch() {
    const name = prompt('Enter Branch / Campus Name (e.g. South Campus, Tech Park Office, Plant 2):');
    if (!name || !name.trim()) return;
    const code = prompt('Enter Branch Code (e.g. SC, TPO, P2):') || name.slice(0, 3).toUpperCase();
    const branch = {
      id: 'br_' + Date.now(),
      name: name.trim(),
      code: code.trim(),
      address: 'Main Facility',
      isDefault: false
    };
    state.branches.push(branch);
    populateClassDropdowns();
    renderHierarchyManager();
    commitState('BRANCH_ADDED', `Added branch ${branch.name}`);
    showToast(`Branch "${branch.name}" created!`, 'success');
  }

  function deleteBranch(id) {
    if (!confirm('Are you sure you want to remove this branch?')) return;
    state.branches = state.branches.filter(b => b.id !== id);
    populateClassDropdowns();
    renderHierarchyManager();
    commitState('BRANCH_DELETED', `Deleted branch ${id}`);
    showToast('Branch removed.', 'info');
  }

  function promptAddGroup() {
    const v = getActiveVocabulary();
    const name = prompt(`Enter ${v.group} Name (e.g. Class 11-A, Dept AI/ML, Morning Batch-2026, Line-1):`);
    if (!name || !name.trim()) return;
    const section = prompt(`Enter ${v.subGroup} (e.g. Section A, Semester 4, Shift 1):`) || 'A';
    const group = {
      id: 'grp_' + Date.now(),
      branchId: state.branches[0] ? state.branches[0].id : 'br_main',
      deptId: 'dept_general',
      name: name.trim(),
      section: section.trim(),
      batch: '2026',
      shift: 'morning'
    };
    state.groups.push(group);
    populateClassDropdowns();
    renderHierarchyManager();
    commitState('GROUP_ADDED', `Added ${v.group} ${group.name}`);
    showToast(`${v.group} "${group.name}" created!`, 'success');
  }

  function deleteGroup(id) {
    if (!confirm('Are you sure you want to remove this group?')) return;
    state.groups = state.groups.filter(g => g.id !== id);
    populateClassDropdowns();
    renderHierarchyManager();
    commitState('GROUP_DELETED', `Deleted group ${id}`);
    showToast('Group removed.', 'info');
  }

  function populateClassDropdowns() {
    const v = getActiveVocabulary();
    const groupNames = new Set(state.groups.map(g => g.name));
    state.students.forEach(s => {
      if (s.classId) groupNames.add(s.classId);
    });
    if (groupNames.size === 0) {
      groupNames.add('Class 10-A');
      groupNames.add('Class 10-B');
    }
    const classList = Array.from(groupNames);

    const dropdowns = [
      document.getElementById('att-class-filter'),
      document.getElementById('stud-filter-class'),
      document.getElementById('rep-class-filter')
    ];

    dropdowns.forEach(dd => {
      if (!dd) return;
      const currentVal = dd.value;
      dd.innerHTML = `<option value="all">All ${escapeHTML(v.groups)}</option>`;
      classList.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c;
        dd.appendChild(opt);
      });
      if (currentVal && Array.from(dd.options).some(o => o.value === currentVal)) {
        dd.value = currentVal;
      }
    });

    // Populate datalist for free-form Department / Grade input
    const classDatalist = document.getElementById('student-class-datalist');
    if (classDatalist) {
      classDatalist.innerHTML = '';
      classList.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        classDatalist.appendChild(opt);
      });
    }

    // Populate branch dropdowns
    const branchDropdowns = [
      document.getElementById('att-branch-filter'),
      document.getElementById('stud-filter-branch'),
      document.getElementById('rep-branch-filter'),
      document.getElementById('student-input-branch')
    ];

    branchDropdowns.forEach(bdd => {
      if (!bdd) return;
      const isInput = bdd.id === 'student-input-branch';
      const cur = bdd.value;
      bdd.innerHTML = isInput ? '' : `<option value="all">All ${escapeHTML(v.branches)}</option>`;
      state.branches.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b.id;
        opt.textContent = b.name;
        bdd.appendChild(opt);
      });
      if (cur && Array.from(bdd.options).some(o => o.value === cur)) {
        bdd.value = cur;
      }
    });
  }

  function renderAllViews() {
    updateDashboardStats();
    renderDashboardCharts();
    renderAttendanceView();
    renderStudentsView();
    renderReportsView();
    renderCalendarView();
    renderLeavesAndHolidaysView();
    renderSettingsView();
  }

  // =========================================================================
  // View 1: Advanced Real-Time Dashboard
  // =========================================================================
  function updateDashboardStats() {
    const today = dom.attDateInput ? dom.attDateInput.value : getLocalDateString();
    const totalStudents = state.students.length;

    let present = 0;
    let absent = 0;
    let late = 0;
    let onLeave = 0;
    let halfday = 0;
    let wfh = 0;

    const dayAtt = state.attendance[today] || {};
    state.students.forEach(s => {
      const rec = dayAtt[s.rollNo];
      if (rec) {
        const m = rec.morning;
        const e = rec.evening;
        if (m === 'present' || e === 'present') present++;
        else if (m === 'wfh' || e === 'wfh') wfh++;
        else if (m === 'halfday' || e === 'halfday') halfday++;
        else if (m === 'late' || e === 'late') late++;
        else if (m === 'leave' || e === 'leave') onLeave++;
        else if (m === 'absent' || e === 'absent') absent++;
      }
    });

    const activeLeaves = state.leaves.filter(l => l.status === 'approved' && l.startDate <= today && l.endDate >= today);
    onLeave = Math.max(onLeave, activeLeaves.length);

    const recorded = present + wfh + absent + late + halfday + onLeave;
    const weighted = present + wfh + (late * 0.8) + (halfday * 0.5) + (onLeave * 0.5);
    const percentage = recorded > 0 ? Math.round((weighted / recorded) * 100) : 0;

    setElText('stat-total-students', totalStudents);
    setElText('stat-present-today', present);
    setElText('stat-absent-today', absent);
    setElText('stat-late-today', late);
    setElText('stat-leave-today', onLeave);
    setElText('stat-wfh-today', wfh);
    setElText('stat-attendance-pct', `${percentage}%`);
    setElText('dash-hero-pct-mirror', `${percentage}%`);
    setElText('dash-hero-present-mirror', present);
    setElText('dash-hero-absent-mirror', absent);
    setElText('dash-hero-late-mirror', late);

    renderBranchBreakdownSummary();
    renderRecentActivityStream();
    renderLowAttendanceDefaulters();
  }

  function renderDashboardCharts(filterRange = 'weekly') {
    if (typeof Chart === 'undefined') return;

    const isDark = state.theme === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#475569';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

    // 1. Weekly / Monthly Trend Line Chart
    const trendCtx = document.getElementById('chart-attendance-trend');
    if (trendCtx) {
      if (state.chartInstances.trend) state.chartInstances.trend.destroy();

      const daysCount = filterRange === 'monthly' ? 30 : (filterRange === 'daily' ? 1 : 7);
      const labels = [];
      const presentData = [];
      const absentData = [];

      for (let i = daysCount - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        labels.push(d.toLocaleDateString(undefined, { weekday: daysCount <= 7 ? 'short' : undefined, month: 'short', day: 'numeric' }));

        let dayPres = 0;
        let dayAbs = 0;
        const dayRec = state.attendance[dateStr] || {};
        state.students.forEach(s => {
          const rec = dayRec[s.rollNo];
          if (rec) {
            if (rec.morning === 'present' || rec.evening === 'present') dayPres++;
            if (rec.morning === 'absent' || rec.evening === 'absent') dayAbs++;
          }
        });
        presentData.push(dayPres);
        absentData.push(dayAbs);
      }

      state.chartInstances.trend = new Chart(trendCtx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Present Students',
              data: presentData,
              borderColor: '#059669',
              backgroundColor: 'rgba(5, 150, 105, 0.12)',
              fill: true,
              tension: 0.35,
              borderWidth: 2.5
            },
            {
              label: 'Absent Students',
              data: absentData,
              borderColor: '#e11d48',
              backgroundColor: 'rgba(225, 29, 72, 0.08)',
              fill: true,
              tension: 0.35,
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: textColor, font: { family: 'Plus Jakarta Sans', weight: 600 } } }
          },
          scales: {
            x: { ticks: { color: textColor }, grid: { color: gridColor } },
            y: { ticks: { color: textColor }, grid: { color: gridColor }, beginAtZero: true }
          }
        }
      });
    }

    // 2. Attendance Status Distribution Doughnut Chart
    const distCtx = document.getElementById('chart-attendance-distribution');
    if (distCtx) {
      if (state.chartInstances.dist) state.chartInstances.dist.destroy();

      const today = dom.attDateInput ? dom.attDateInput.value : new Date().toISOString().split('T')[0];
      const dayAtt = state.attendance[today] || {};
      let p = 0, a = 0, l = 0, hd = 0, lv = 0;

      state.students.forEach(s => {
        const rec = dayAtt[s.rollNo];
        if (rec) {
          ['morning', 'evening'].forEach(sess => {
            const status = rec[sess];
            if (status === 'present') p++;
            else if (status === 'absent') a++;
            else if (status === 'late') l++;
            else if (status === 'halfday') hd++;
            else if (status === 'leave') lv++;
          });
        }
      });

      if (p === 0 && a === 0 && l === 0 && hd === 0 && lv === 0) {
        p = 1; // placeholder visual
      }

      state.chartInstances.dist = new Chart(distCtx, {
        type: 'doughnut',
        data: {
          labels: ['Present', 'Absent', 'Late', 'Half Day', 'Leave'],
          datasets: [{
            data: [p, a, l, hd, lv],
            backgroundColor: ['#059669', '#e11d48', '#d97706', '#0284c7', '#7c3aed'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { color: textColor, padding: 14 } }
          },
          cutout: '72%'
        }
      });
    }
  }


  function renderBranchBreakdownSummary() {
    const container = document.getElementById('dashboard-branch-breakdown-body');
    if (!container) return;
    const today = dom.attDateInput ? dom.attDateInput.value : new Date().toISOString().split('T')[0];
    const dayAtt = state.attendance[today] || {};
    const v = getActiveVocabulary();

    if (state.branches.length === 0) {
      container.innerHTML = '<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 14px;">No branch records available.</td></tr>';
      return;
    }

    container.innerHTML = state.branches.map(b => {
      const branchStudents = state.students.filter(s => (s.branchId || 'br_main') === b.id);
      const total = branchStudents.length;
      let p = 0, a = 0;
      branchStudents.forEach(s => {
        const rec = dayAtt[s.rollNo];
        if (rec) {
          if (rec.morning === 'present' || rec.evening === 'present' || rec.morning === 'wfh' || rec.evening === 'wfh') p++;
          else if (rec.morning === 'absent' || rec.evening === 'absent') a++;
        }
      });
      const pct = total > 0 ? Math.round((p / total) * 100) : 0;
      return `
        <tr>
          <td><strong>${escapeHTML(b.name)}</strong></td>
          <td><code>${escapeHTML(b.code || 'BR')}</code></td>
          <td>${total}</td>
          <td><span style="color: var(--status-present); font-weight: 600;">${p} Present</span> / <span style="color: var(--status-absent); font-weight: 600;">${a} Absent</span></td>
          <td><span class="badge ${pct >= 75 ? 'badge-present' : 'badge-defaulter'}">${pct}% Turnout</span></td>
        </tr>
      `;
    }).join('');
  }

  function renderRecentActivityStream() {
    const list = document.getElementById('dashboard-recent-activity');
    if (!list) return;
    list.innerHTML = '';
    if (state.auditLogs.length === 0) {
      list.innerHTML = '<div style="padding: 16px; color: var(--text-light); text-align: center;">No activity recorded yet.</div>';
      return;
    }
    state.auditLogs.slice(0, 6).forEach(log => {
      const item = document.createElement('div');
      item.className = 'notification-item';
      item.innerHTML = `
        <div style="font-weight: 600; font-size: 0.85rem; color: var(--text-main);">${escapeHTML(log.action)}</div>
        <div style="font-size: 0.78rem; color: var(--text-muted);">${escapeHTML(log.details || '')}</div>
        <div class="notification-time"><i class="far fa-clock"></i> ${new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} by ${escapeHTML(log.user)}</div>
      `;
      list.appendChild(item);
    });
  }

  function renderLowAttendanceDefaulters() {
    const tableBody = document.getElementById('dashboard-defaulters-body');
    if (!tableBody) return;
    tableBody.innerHTML = '';

    const threshold = state.settings.lowAttendanceThreshold || 75;
    const today = new Date().toISOString().split('T')[0];
    const monthStart = new Date();
    monthStart.setDate(1);
    const startStr = monthStart.toISOString().split('T')[0];

    const defaulters = [];
    state.students.forEach(s => {
      const stats = SkillSumReports.calculateStudentStats(s, state.attendance, startStr, today);
      if (stats.percentage < threshold && stats.totalSessions > 0) {
        defaulters.push({ ...stats, student: s });
      }
    });

    if (defaulters.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--status-present); padding: 14px;"><i class="fas fa-check-circle"></i> Excellent! No student below the attendance threshold.</td></tr>';
      return;
    }

    defaulters.slice(0, 5).forEach(d => {
      const tr = document.createElement('tr');
      const safeRoll = escapeHTML(d.student.rollNo);
      tr.innerHTML = `
        <td>
          <div class="student-cell">
            <div class="student-avatar" style="width: 28px; height: 28px; font-size: 0.72rem;">${escapeHTML(d.student.name[0])}</div>
            <div class="student-info">
              <span class="student-name" style="font-size: 0.82rem;">${escapeHTML(d.student.name)}</span>
              <span class="student-sub">${safeRoll}</span>
            </div>
          </div>
        </td>
        <td>${escapeHTML(d.student.classId || 'N/A')}</td>
        <td><span class="badge badge-defaulter">${escapeHTML(d.percentage)}%</span></td>
        <td>
          <button class="btn btn-sm btn-outline-primary" onclick="SkillSumApp.openStudentProfile('${safeRoll}')">
            View
          </button>
        </td>
      `;
      tableBody.appendChild(tr);
    });
  }

  // =========================================================================
  // View 2: Smart Attendance Marking
  // =========================================================================
  function updateAttendanceSummaryBar(displayList, dayAttendance, filterSession) {
    let present = 0, absent = 0, late = 0, halfday = 0, leave = 0, wfh = 0, unmarked = 0;

    displayList.forEach(s => {
      const rec = dayAttendance[s.rollNo];
      let status = null;
      if (rec) {
        if (filterSession === 'morning') status = rec.morning;
        else if (filterSession === 'evening') status = rec.evening;
        else status = rec.morning || rec.evening;
      }
      if (!status) unmarked++;
      else if (status === 'present') present++;
      else if (status === 'absent') absent++;
      else if (status === 'late') late++;
      else if (status === 'halfday') halfday++;
      else if (status === 'leave') leave++;
      else if (status === 'wfh') wfh++;
      else unmarked++;
    });

    setElText('att-summary-total', displayList.length);
    setElText('att-summary-present', present);
    setElText('att-summary-absent', absent);
    setElText('att-summary-late', late);
    setElText('att-summary-halfday', halfday);
    setElText('att-summary-leave', leave);
    setElText('att-summary-wfh', wfh);
    setElText('att-summary-unmarked', unmarked);

    // Update Save button label & styling based on unsaved state
    const saveHeaderBtn = document.getElementById('btn-save-attendance-header');
    const saveInlineBtn = document.getElementById('btn-save-attendance-inline');
    const headerText = document.getElementById('btn-save-attendance-header-text');
    const inlineText = document.getElementById('btn-save-attendance-inline-text');

    if (state.hasUnsavedAttendance) {
      if (saveHeaderBtn) saveHeaderBtn.classList.add('btn-has-unsaved');
      if (saveInlineBtn) saveInlineBtn.classList.add('btn-has-unsaved');
      if (headerText) headerText.textContent = 'Save Attendance (Unsaved)';
      if (inlineText) inlineText.textContent = 'Save to Firebase (Unsaved)';
    } else {
      if (saveHeaderBtn) saveHeaderBtn.classList.remove('btn-has-unsaved');
      if (saveInlineBtn) saveInlineBtn.classList.remove('btn-has-unsaved');
      if (headerText) headerText.textContent = 'Save Attendance';
      if (inlineText) inlineText.textContent = 'Save Attendance';
    }
  }

  function renderAttendanceView() {
    const tableBody = document.getElementById('attendance-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = '';

    const dateKey = dom.attDateInput ? dom.attDateInput.value : new Date().toISOString().split('T')[0];
    const filterBranch = dom.attBranchFilter ? dom.attBranchFilter.value : 'all';
    const filterClass = dom.attClassFilter ? dom.attClassFilter.value : 'all';
    const filterSession = dom.attSessionSelect ? dom.attSessionSelect.value : 'morning';

    let displayList = state.students;
    if (filterBranch !== 'all') {
      displayList = displayList.filter(s => (s.branch === filterBranch) || (!s.branch && filterBranch === 'Main Campus'));
    }
    if (filterClass !== 'all') {
      displayList = displayList.filter(s => (s.classId === filterClass) || (s.class === filterClass));
    }

    const dayAttendance = state.attendance[dateKey] || {};
    const isLocked = state.lockedDates[dateKey] && state.lockedDates[dateKey].locked;

    updateAttendanceSummaryBar(displayList, dayAttendance, filterSession);

    if (displayList.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="4" style="text-align: center; padding: 36px 20px; color: var(--text-light);">
            <i class="fas fa-users-slash" style="font-size: 2.2rem; margin-bottom: 12px; display: block; color: var(--text-muted);"></i>
            <div style="font-weight: 600; font-size: 0.95rem; color: var(--text-main);">No members found for selected criteria</div>
            <div style="font-size: 0.82rem; margin-top: 4px;">Adjust your Branch or Class filter, or enroll members in the Directory.</div>
          </td>
        </tr>
      `;
      return;
    }

    displayList.forEach(student => {
      const rec = dayAttendance[student.rollNo] || { morning: null, evening: null };
      const status = filterSession === 'evening' ? rec.evening : rec.morning;
      const statusTime = filterSession === 'evening' ? rec.eveningTime : rec.morningTime;

      const tr = document.createElement('tr');
      tr.id = `att-row-${student.rollNo}`;
      tr.className = 'att-card-row';
      const safeRoll = escapeHTML(student.rollNo);
      tr.innerHTML = `
        <td class="att-col-roll" style="font-weight: 700; color: var(--navy-900);">${safeRoll}</td>
        <td class="att-col-student">
          <div class="student-cell">
            <div class="student-avatar">${escapeHTML((student.name && student.name[0]) || 'M')}</div>
            <div class="student-info">
              <span class="student-name">${escapeHTML(student.name)}</span>
              <span class="student-sub"><span class="student-roll-inline">ID: ${safeRoll}</span> &bull; ${escapeHTML(student.classId || student.class || 'General')} &bull; ${escapeHTML(student.branch || 'Main Campus')}</span>
            </div>
          </div>
        </td>
        <td class="att-col-status">
          <span class="badge badge-${escapeHTML(status || 'neutral')}" id="badge-${safeRoll}">${status ? escapeHTML(status.toUpperCase()) : 'NOT MARKED'}</span>
          <span id="time-${safeRoll}" style="font-size: 0.72rem; color: var(--text-light); margin-left: 6px;">${statusTime ? escapeHTML(statusTime) : ''}</span>
        </td>
        <td class="att-col-actions">
          <div class="status-btn-group" id="btn-group-${safeRoll}">
            <button class="status-btn btn-p ${status === 'present' ? 'selected' : ''}" title="Present (100%)"
              onclick="SkillSumApp.markAttendance('${safeRoll}', '${escapeHTML(filterSession)}', 'present')" ${isLocked ? 'disabled' : ''}>Present</button>
            <button class="status-btn btn-wfh ${status === 'wfh' ? 'selected' : ''}" title="Work From Home / Remote (100%)"
              onclick="SkillSumApp.markAttendance('${safeRoll}', '${escapeHTML(filterSession)}', 'wfh')" ${isLocked ? 'disabled' : ''}>Work From Home</button>
            <button class="status-btn btn-a ${status === 'absent' ? 'selected' : ''}" title="Absent (0%)"
              onclick="SkillSumApp.markAttendance('${safeRoll}', '${escapeHTML(filterSession)}', 'absent')" ${isLocked ? 'disabled' : ''}>Absent</button>
            <button class="status-btn btn-l ${status === 'late' ? 'selected' : ''}" title="Late (80%)"
              onclick="SkillSumApp.markAttendance('${safeRoll}', '${escapeHTML(filterSession)}', 'late')" ${isLocked ? 'disabled' : ''}>Late</button>
            <button class="status-btn btn-hd ${status === 'halfday' ? 'selected' : ''}" title="Half Day (50%)"
              onclick="SkillSumApp.markAttendance('${safeRoll}', '${escapeHTML(filterSession)}', 'halfday')" ${isLocked ? 'disabled' : ''}>Half Day</button>
            <button class="status-btn btn-lv ${status === 'leave' ? 'selected' : ''}" title="Authorized Leave"
              onclick="SkillSumApp.markAttendance('${safeRoll}', '${escapeHTML(filterSession)}', 'leave')" ${isLocked ? 'disabled' : ''}>Leave</button>
            <button class="status-btn btn-h ${status === 'holiday' ? 'selected' : ''}" title="Holiday"
              onclick="SkillSumApp.markAttendance('${safeRoll}', '${escapeHTML(filterSession)}', 'holiday')" ${isLocked ? 'disabled' : ''}>Holiday</button>
          </div>
        </td>
      `;
      tableBody.appendChild(tr);
    });

    updateLockStatusIndicator();
  }

  function markAttendance(rollNo, session, status) {
    const dateKey = dom.attDateInput ? dom.attDateInput.value : '';
    if (!dateKey) {
      showToast('Please select a valid attendance date.', 'error');
      return;
    }
    if (state.lockedDates[dateKey] && state.lockedDates[dateKey].locked) {
      showToast('Attendance for this date is locked by administration.', 'error');
      return;
    }

    const timeValue = (dom.attTimeInput && dom.attTimeInput.value) || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const student = state.students.find(s => s.rollNo === rollNo);

    if (!state.attendance[dateKey]) state.attendance[dateKey] = {};
    if (!state.attendance[dateKey][rollNo]) {
      state.attendance[dateKey][rollNo] = {
        rollNo,
        name: student ? student.name : rollNo,
        branch: student ? (student.branch || 'Main Campus') : 'Main Campus',
        classId: student ? (student.classId || student.class || 'General') : 'General',
        morning: null,
        evening: null,
        createdAt: new Date().toISOString()
      };
    }

    const rec = state.attendance[dateKey][rollNo];
    rec.updatedAt = new Date().toISOString();
    rec.updatedBy = state.currentUser ? state.currentUser.email : 'local_admin';

    if (session === 'full-day') {
      rec.morning = status;
      rec.morningTime = timeValue;
      rec.evening = status;
      rec.eveningTime = timeValue;
    } else {
      rec[session] = status;
      rec[`${session}Time`] = timeValue;
    }

    // Direct DOM fast-update without rebuilding the whole table
    const badge = document.getElementById(`badge-${rollNo}`);
    const timeEl = document.getElementById(`time-${rollNo}`);
    const btnGroup = document.getElementById(`btn-group-${rollNo}`);

    if (badge) {
      badge.className = `badge badge-${escapeHTML(status)}`;
      badge.textContent = status.toUpperCase();
    }
    if (timeEl) {
      timeEl.textContent = timeValue;
    }
    if (btnGroup) {
      const btns = btnGroup.querySelectorAll('.status-btn');
      btns.forEach(b => b.classList.remove('selected'));
      const activeBtn = btnGroup.querySelector(`.btn-${status === 'halfday' ? 'hd' : (status === 'leave' ? 'lv' : (status === 'holiday' ? 'h' : status[0]))}`);
      if (activeBtn) activeBtn.classList.add('selected');
    }

    state.hasUnsavedAttendance = true;

    // Recalculate summary bar
    const filterBranch = dom.attBranchFilter ? dom.attBranchFilter.value : 'all';
    const filterClass = dom.attClassFilter ? dom.attClassFilter.value : 'all';
    let displayList = state.students;
    if (filterBranch !== 'all') {
      displayList = displayList.filter(s => (s.branch === filterBranch) || (!s.branch && filterBranch === 'Main Campus'));
    }
    if (filterClass !== 'all') {
      displayList = displayList.filter(s => (s.classId === filterClass) || (s.class === filterClass));
    }
    updateAttendanceSummaryBar(displayList, state.attendance[dateKey], session);
  }

  function markBulkAttendance(status) {
    const dateKey = dom.attDateInput ? dom.attDateInput.value : '';
    if (!dateKey) {
      showToast('Please select a valid attendance date.', 'error');
      return;
    }
    if (state.lockedDates[dateKey] && state.lockedDates[dateKey].locked) {
      showToast('Attendance for this date is locked.', 'error');
      return;
    }

    const session = dom.attSessionSelect ? dom.attSessionSelect.value : 'morning';
    const filterBranch = dom.attBranchFilter ? dom.attBranchFilter.value : 'all';
    const filterClass = dom.attClassFilter ? dom.attClassFilter.value : 'all';
    const timeValue = (dom.attTimeInput && dom.attTimeInput.value) || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let targetStudents = state.students;
    if (filterBranch !== 'all') {
      targetStudents = targetStudents.filter(s => (s.branch === filterBranch) || (!s.branch && filterBranch === 'Main Campus'));
    }
    if (filterClass !== 'all') {
      targetStudents = targetStudents.filter(s => (s.classId === filterClass) || (s.class === filterClass));
    }

    if (targetStudents.length === 0) {
      showToast('No members found to mark.', 'warning');
      return;
    }

    if (!state.attendance[dateKey]) state.attendance[dateKey] = {};

    targetStudents.forEach(s => {
      if (!state.attendance[dateKey][s.rollNo]) {
        state.attendance[dateKey][s.rollNo] = {
          rollNo: s.rollNo,
          name: s.name,
          branch: s.branch || 'Main Campus',
          classId: s.classId || s.class || 'General',
          morning: null,
          evening: null,
          createdAt: new Date().toISOString()
        };
      }
      const rec = state.attendance[dateKey][s.rollNo];
      rec.updatedAt = new Date().toISOString();
      rec.updatedBy = state.currentUser ? state.currentUser.email : 'local_admin';

      if (session === 'full-day') {
        rec.morning = status;
        rec.morningTime = timeValue;
        rec.evening = status;
        rec.eveningTime = timeValue;
      } else {
        rec[session] = status;
        rec[`${session}Time`] = timeValue;
      }
    });

    state.hasUnsavedAttendance = true;
    renderAttendanceView();
    showToast(`Marked all ${targetStudents.length} as ${status.toUpperCase()} (Click Save Attendance to persist)`, 'info');
  }

  function clearAttendanceSelection() {
    const dateKey = dom.attDateInput ? dom.attDateInput.value : '';
    if (!dateKey) return;
    if (state.lockedDates[dateKey] && state.lockedDates[dateKey].locked) {
      showToast('Attendance for this date is locked.', 'error');
      return;
    }

    const session = dom.attSessionSelect ? dom.attSessionSelect.value : 'morning';
    const filterBranch = dom.attBranchFilter ? dom.attBranchFilter.value : 'all';
    const filterClass = dom.attClassFilter ? dom.attClassFilter.value : 'all';

    let targetStudents = state.students;
    if (filterBranch !== 'all') {
      targetStudents = targetStudents.filter(s => (s.branch === filterBranch) || (!s.branch && filterBranch === 'Main Campus'));
    }
    if (filterClass !== 'all') {
      targetStudents = targetStudents.filter(s => (s.classId === filterClass) || (s.class === filterClass));
    }

    if (!state.attendance[dateKey]) return;

    targetStudents.forEach(s => {
      if (state.attendance[dateKey][s.rollNo]) {
        if (session === 'full-day') {
          state.attendance[dateKey][s.rollNo].morning = null;
          state.attendance[dateKey][s.rollNo].evening = null;
        } else {
          state.attendance[dateKey][s.rollNo][session] = null;
        }
      }
    });

    state.hasUnsavedAttendance = true;
    renderAttendanceView();
    showToast('Cleared attendance selections for current view.', 'info');
  }

  /**
   * Save Attendance to Firebase Realtime Database with validation, atomic persistence, and audit trail
   */
  async function saveAttendance() {
    if (state.isSavingAttendance) return;

    const dateKey = dom.attDateInput ? dom.attDateInput.value : '';
    if (!dateKey) {
      showToast('Please select a valid attendance date before saving.', 'error');
      return;
    }

    if (state.lockedDates[dateKey] && state.lockedDates[dateKey].locked) {
      showToast('Attendance for this date is locked by administration.', 'error');
      return;
    }

    const filterBranch = dom.attBranchFilter ? dom.attBranchFilter.value : 'all';
    const filterClass = dom.attClassFilter ? dom.attClassFilter.value : 'all';
    const filterSession = dom.attSessionSelect ? dom.attSessionSelect.value : 'morning';

    let visibleStudents = state.students;
    if (filterBranch !== 'all') {
      visibleStudents = visibleStudents.filter(s => (s.branch === filterBranch) || (!s.branch && filterBranch === 'Main Campus'));
    }
    if (filterClass !== 'all') {
      visibleStudents = visibleStudents.filter(s => (s.classId === filterClass) || (s.class === filterClass));
    }

    if (visibleStudents.length === 0) {
      showToast('No members found in this group to save attendance for.', 'warning');
      return;
    }

    const dayRecords = state.attendance[dateKey] || {};
    let markedCount = 0;
    visibleStudents.forEach(s => {
      const rec = dayRecords[s.rollNo];
      if (rec && (rec.morning || rec.evening)) {
        markedCount++;
      }
    });

    if (markedCount === 0) {
      showToast('No attendance marked yet. Please select statuses before saving.', 'warning');
      return;
    }

    // Set Loading state on UI
    state.isSavingAttendance = true;
    const saveHeaderBtn = document.getElementById('btn-save-attendance-header');
    const saveInlineBtn = document.getElementById('btn-save-attendance-inline');
    const headerText = document.getElementById('btn-save-attendance-header-text');
    const inlineText = document.getElementById('btn-save-attendance-inline-text');

    if (saveHeaderBtn) saveHeaderBtn.disabled = true;
    if (saveInlineBtn) saveInlineBtn.disabled = true;
    if (headerText) headerText.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    if (inlineText) inlineText.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving to Firebase...';

    const uid = state.currentUser ? state.currentUser.uid : 'local_device';
    const auditEntry = {
      timestamp: new Date().toISOString(),
      action: 'ATTENDANCE_SAVED',
      user: state.currentUser ? state.currentUser.email : 'Admin',
      details: `Date: ${dateKey}, Session: ${filterSession}, Branch: ${filterBranch}, Class: ${filterClass}, Records: ${markedCount}`
    };

    try {
      const res = await SkillSumDB.saveAttendanceDate(uid, dateKey, state.attendance[dateKey], { auditLog: auditEntry });

      if (res && res.success) {
        window.SkillSumAnalytics?.logEvent("attendance_saved", {
          records_count: Number(markedCount) || 0,
          session: String(filterSession || "unknown")
        });
        state.hasUnsavedAttendance = false;
        if (res.records) {
          state.attendance[dateKey] = res.records;
        }
        logAudit('ATTENDANCE_SAVED', `Date: ${dateKey}, Records: ${markedCount}`);

        if (headerText) headerText.innerHTML = `<i class="fas fa-check-circle"></i> Saved (${markedCount})`;
        if (inlineText) inlineText.innerHTML = `<i class="fas fa-check-circle"></i> Saved (${markedCount})`;

        if (saveHeaderBtn) saveHeaderBtn.classList.remove('btn-has-unsaved');
        if (saveInlineBtn) saveInlineBtn.classList.remove('btn-has-unsaved');

        const syncMsg = res.synced
          ? `Attendance saved & synced to Firebase Realtime Database (${markedCount} records).`
          : `Attendance saved locally (${markedCount} records). Will sync to Firebase when online.`;
        showToast(syncMsg, 'success');

        // Synchronize report dates if daily report is active so reports reflect this saved date
        const repStart = document.getElementById('rep-start-date');
        const repEnd = document.getElementById('rep-end-date');
        const repType = document.getElementById('rep-type-select')?.value || 'daily';
        if (repType === 'daily' && repStart) {
          repStart.value = dateKey;
          if (repEnd) repEnd.value = dateKey;
        }

        // Automatic Report & Dashboard Updates
        updateDashboardStats();
        renderBranchBreakdownSummary();
        generateAndDisplayReport();
        renderCalendarView();

        // Refresh attendance summary bar on attendance page
        const curSession = dom.attSessionSelect ? dom.attSessionSelect.value : 'morning';
        updateAttendanceSummaryBar(visibleStudents, state.attendance[dateKey], curSession);
      } else {
        throw new Error(res ? (res.error || 'Write rejected by database') : 'Unknown write failure');
      }
    } catch (err) {
      console.error('[SkillSum AMS] Failed to save attendance:', err);
      showToast(`Save Error: ${err.message}. Your selections were preserved; please retry.`, 'error');
      if (headerText) headerText.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Retry Save';
      if (inlineText) inlineText.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Retry Save';
    } finally {
      state.isSavingAttendance = false;
      setTimeout(() => {
        if (saveHeaderBtn) saveHeaderBtn.disabled = false;
        if (saveInlineBtn) saveInlineBtn.disabled = false;
        if (!state.hasUnsavedAttendance) {
          if (headerText) headerText.textContent = 'Save Attendance';
          if (inlineText) inlineText.textContent = 'Save Attendance';
        }
      }, 1800);
    }
  }

  function toggleLockAttendance() {
    if (state.userRole === 'teacher') {
      showToast('Only Admins can lock or unlock attendance.', 'error');
      return;
    }

    const dateKey = dom.attDateInput.value;
    const isCurrentlyLocked = state.lockedDates[dateKey] && state.lockedDates[dateKey].locked;

    if (isCurrentlyLocked) {
      delete state.lockedDates[dateKey];
      commitState('Attendance Unlocked', `Date: ${dateKey}`);
      showToast(`Attendance for ${dateKey} unlocked.`, 'success');
    } else {
      state.lockedDates[dateKey] = {
        locked: true,
        lockedBy: state.currentUser ? state.currentUser.email : 'Admin',
        lockedAt: new Date().toISOString()
      };
      commitState('Attendance Locked', `Date: ${dateKey}`);
      showToast(`Attendance for ${dateKey} is now locked and protected.`, 'success');
    }

    updateLockStatusIndicator();
    renderAttendanceView();
  }

  function updateLockStatusIndicator() {
    const dateKey = dom.attDateInput ? dom.attDateInput.value : '';
    const lockBtn = document.getElementById('btn-lock-attendance');
    const lockPill = document.getElementById('attendance-lock-pill');
    const isLocked = state.lockedDates[dateKey] && state.lockedDates[dateKey].locked;

    if (lockBtn) {
      lockBtn.innerHTML = isLocked
        ? '<i class="fas fa-lock-open"></i> Unlock Date'
        : '<i class="fas fa-lock"></i> Lock Attendance';
      lockBtn.className = isLocked ? 'btn btn-sm btn-outline-primary' : 'btn btn-sm btn-danger';
    }

    if (lockPill) {
      if (isLocked) {
        lockPill.style.display = 'inline-flex';
        lockPill.textContent = 'Locked & Verified';
      } else {
        lockPill.style.display = 'none';
      }
    }
  }

  // =========================================================================
  // View 3: Student Management (Complete CRUD & Bulk)
  // =========================================================================
  function renderStudentsView() {
    const tableBody = document.getElementById('students-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = '';

    const search = (document.getElementById('stud-search-input')?.value || '').toLowerCase().trim();
    const filterClass = document.getElementById('stud-filter-class')?.value || 'all';
    const filterBranch = document.getElementById('stud-filter-branch')?.value || 'all';

    let list = state.students;
    if (filterBranch !== 'all') {
      list = list.filter(s => (s.branch === filterBranch) || (!s.branch && filterBranch === 'Main Campus'));
    }
    if (filterClass !== 'all') {
      list = list.filter(s => (s.classId === filterClass) || (s.class === filterClass));
    }
    if (search) {
      list = list.filter(s =>
        s.rollNo.toLowerCase().includes(search) ||
        s.name.toLowerCase().includes(search) ||
        (s.email && s.email.toLowerCase().includes(search))
      );
    }

    setElText('students-count-badge', `${list.length} Students`);

    if (list.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 24px; color: var(--text-light);">No student records found.</td></tr>';
      return;
    }

    list.forEach(s => {
      const tr = document.createElement('tr');
      tr.className = 'student-card-row';
      tr.id = `stud-row-${s.rollNo}`;
      const safeRoll = escapeHTML(s.rollNo);
      const safeName = escapeHTML(s.name);
      const safeEmail = escapeHTML(s.email || 'No email registered');
      const safeClass = escapeHTML(s.classId || s.class || 'N/A');
      const safeBatch = escapeHTML(s.batch || '2026-A');
      const safeBranch = escapeHTML(s.branch || 'Main Campus');
      const safePhone = escapeHTML(s.phone || '-');
      const isInactive = s.status === 'inactive';
      const statusBadge = `<span class="badge ${isInactive ? 'badge-absent' : 'badge-present'}">${isInactive ? 'Inactive' : 'Active'}</span>`;

      tr.innerHTML = `
        <td class="stud-col-roll" style="font-weight: 700;">${safeRoll}</td>
        <td class="stud-col-info">
          <div class="student-cell">
            <div class="student-avatar">${escapeHTML((s.name && s.name[0]) || 'S')}</div>
            <div class="student-info">
              <span class="student-name">${safeName}</span>
              <span class="student-sub">${safeEmail}</span>
              <div class="student-mobile-meta">
                <span class="meta-tag"><i class="fas fa-id-card"></i> ${safeRoll}</span>
                <span class="meta-tag"><i class="fas fa-graduation-cap"></i> ${safeClass}</span>
                <span class="meta-tag"><i class="fas fa-calendar-alt"></i> ${safeBatch}</span>
                <span class="meta-tag"><i class="fas fa-map-marker-alt"></i> ${safeBranch}</span>
                ${safePhone !== '-' ? `<span class="meta-tag"><i class="fas fa-phone"></i> ${safePhone}</span>` : ''}
              </div>
            </div>
          </div>
        </td>
        <td class="stud-col-class">${safeClass}</td>
        <td class="stud-col-batch">${safeBatch}</td>
        <td class="stud-col-phone">${safePhone}</td>
        <td class="stud-col-status">${statusBadge}</td>
        <td class="stud-col-actions">
          <div class="student-action-row">
            <button class="btn btn-sm btn-secondary stud-action-btn" title="View Profile" onclick="SkillSumApp.openStudentProfile('${safeRoll}')">
              <i class="fas fa-eye"></i> <span class="action-btn-text">View</span>
            </button>
            <button class="btn btn-sm btn-secondary stud-action-btn" title="Edit Student" onclick="SkillSumApp.openEditStudentModal('${safeRoll}')">
              <i class="fas fa-pen"></i> <span class="action-btn-text">Edit</span>
            </button>
            <button class="btn btn-sm btn-danger stud-action-btn" title="Delete Student" onclick="SkillSumApp.deleteStudent('${safeRoll}')">
              <i class="fas fa-trash"></i> <span class="action-btn-text">Delete</span>
            </button>
          </div>
        </td>
      `;
      tableBody.appendChild(tr);
    });
  }

  function openAddStudentModal() {
    document.getElementById('student-modal-title').textContent = 'Add New Student';
    document.getElementById('student-edit-mode').value = 'create';
    const rollInput = document.getElementById('student-input-roll');
    if (rollInput) {
      rollInput.value = '';
      rollInput.removeAttribute('readonly');
    }
    const nameInput = document.getElementById('student-input-name');
    if (nameInput) nameInput.value = '';
    const emailInput = document.getElementById('student-input-email');
    if (emailInput) emailInput.value = '';
    const phoneInput = document.getElementById('student-input-phone');
    if (phoneInput) phoneInput.value = '';
    const classInput = document.getElementById('student-input-class');
    if (classInput) classInput.value = '';
    const batchInput = document.getElementById('student-input-batch');
    if (batchInput) batchInput.value = '';
    const deptInput = document.getElementById('student-input-dept');
    if (deptInput) deptInput.value = '';
    openModal('student-modal');
  }

  function openEditStudentModal(rollNo) {
    const s = state.students.find(x => x.rollNo === rollNo);
    if (!s) return;
    document.getElementById('student-modal-title').textContent = 'Edit Student Details';
    document.getElementById('student-edit-mode').value = 'edit';
    const rollInput = document.getElementById('student-input-roll');
    if (rollInput) {
      rollInput.value = s.rollNo;
      rollInput.setAttribute('readonly', 'true');
    }
    const nameInput = document.getElementById('student-input-name');
    if (nameInput) nameInput.value = s.name || '';
    const emailInput = document.getElementById('student-input-email');
    if (emailInput) emailInput.value = s.email || '';
    const phoneInput = document.getElementById('student-input-phone');
    if (phoneInput) phoneInput.value = s.phone || '';
    const classInput = document.getElementById('student-input-class');
    if (classInput) classInput.value = s.classId || s.department || '';
    const batchInput = document.getElementById('student-input-batch');
    if (batchInput) batchInput.value = s.batch || '';
    const deptInput = document.getElementById('student-input-dept');
    if (deptInput) deptInput.value = s.department || '';
    openModal('student-modal');
  }

  function saveStudentForm() {
    const mode = document.getElementById('student-edit-mode').value;
    const rollNo = (document.getElementById('student-input-roll')?.value || '').trim();
    const name = (document.getElementById('student-input-name')?.value || '').trim();
    const email = (document.getElementById('student-input-email')?.value || '').trim();
    const phone = (document.getElementById('student-input-phone')?.value || '').trim();
    const classId = (document.getElementById('student-input-class')?.value || '').trim();
    const batch = (document.getElementById('student-input-batch')?.value || '').trim();
    const department = (document.getElementById('student-input-dept')?.value || '').trim();
    const branch = document.getElementById('student-input-branch')?.value || 'Main Campus';

    if (!rollNo || !name) {
      showToast('Enrollment / PRN and Full Name are required.', 'error');
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }

    if (mode === 'create') {
      if (state.students.some(s => s.rollNo && s.rollNo.toLowerCase() === rollNo.toLowerCase())) {
        showToast('A student with this Enrollment / PRN already exists!', 'error');
        return;
      }
      state.students.push({
        id: 'stud_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
        rollNo,
        name,
        email,
        phone,
        classId: classId || 'General',
        class: classId || 'General',
        batch: batch || 'General',
        department: department || classId || 'General',
        branch,
        enrollmentDate: new Date().toISOString().split('T')[0],
        status: 'active'
      });
      commitState('Student Created', `PRN: ${rollNo}, Name: ${name}`);
      showToast('Student added successfully!', 'success');
    } else {
      const idx = state.students.findIndex(s => s.rollNo === rollNo);
      if (idx !== -1) {
        state.students[idx] = {
          ...state.students[idx],
          name,
          email,
          phone,
          classId: classId || state.students[idx].classId || 'General',
          class: classId || state.students[idx].classId || 'General',
          batch: batch || state.students[idx].batch || 'General',
          department: department || state.students[idx].department || 'General'
        };
        commitState('Student Updated', `PRN: ${rollNo}`);
        showToast('Student details updated!', 'success');
      }
    }

    closeModal('student-modal');
    populateClassDropdowns();
    renderStudentsView();
    renderAttendanceView();
    updateDashboardStats();
  }

  function deleteStudent(rollNo) {
    if (!confirm(`Are you sure you want to remove student ID: ${rollNo}?`)) return;
    state.students = state.students.filter(s => s.rollNo !== rollNo);
    commitState('Student Removed', `Roll: ${rollNo}`);
    renderStudentsView();
    renderAttendanceView();
    updateDashboardStats();
    showToast('Student deleted.', 'success');
  }

  function openStudentProfile(rollNo) {
    const student = state.students.find(s => s.rollNo === rollNo);
    if (!student) return;

    setElText('prof-name', student.name);
    setElText('prof-roll', student.rollNo);
    setElText('prof-class', student.classId || 'N/A');
    setElText('prof-batch', student.batch || '2026-A');
    setElText('prof-email', student.email || 'N/A');
    setElText('prof-phone', student.phone || 'N/A');

    // Calculate all-time and monthly attendance stats
    const today = new Date().toISOString().split('T')[0];
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    const stats = SkillSumReports.calculateStudentStats(student, state.attendance, monthStart, today);

    setElText('prof-sessions', stats.totalSessions);
    setElText('prof-present', stats.presentCount);
    setElText('prof-absent', stats.absentCount);
    setElText('prof-percentage', `${stats.percentage}%`);

    // Render Timeline of latest 10 attendance events
    const timeline = document.getElementById('prof-timeline-container');
    if (timeline) {
      timeline.innerHTML = '';
      const dates = Object.keys(state.attendance).sort().reverse().slice(0, 10);
      dates.forEach(d => {
        const rec = state.attendance[d] && state.attendance[d][rollNo];
        if (rec) {
          const item = document.createElement('div');
          item.style.padding = '8px 12px';
          item.style.borderLeft = '3px solid var(--primary-600)';
          item.style.background = 'var(--bg-muted)';
          item.style.marginBottom = '6px';
          item.style.borderRadius = '4px';
          item.innerHTML = `
            <strong>${d}</strong>: Morning: <em>${rec.morning || 'N/A'}</em> | Evening: <em>${rec.evening || 'N/A'}</em>
          `;
          timeline.appendChild(item);
        }
      });
    }

    openModal('student-profile-modal');
  }

  // =========================================================================
  // Excel Template Download & Bulk Import Validation Engine
  // =========================================================================
  let pendingImportRecords = [];
  let pendingImportFileName = '';

  /**
   * Generates and downloads the official SkillSum Excel import template (.xlsx)
   */
  function downloadExcelTemplate() {
    const headers = [
      'Enrollment / PRN',
      'Full Name',
      'Email Address',
      'Phone Number',
      'Department / Grade',
      'Semester / Course / Batch',
      'Department / Stream'
    ];

    const filenameXlsx = 'SkillSum_Student_Import_Template.xlsx';
    const filenameCsv = 'SkillSum_Student_Import_Template.csv';
    const mimeXlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    if (typeof XLSX !== 'undefined') {
      const ws = XLSX.utils.aoa_to_sheet([headers]);
      ws['!cols'] = [
        { wch: 20 },
        { wch: 24 },
        { wch: 28 },
        { wch: 18 },
        { wch: 24 },
        { wch: 28 },
        { wch: 24 }
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Students');
      const b64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      if (typeof SkillSumUtils !== 'undefined' && SkillSumUtils.downloadOrSaveFile) {
        SkillSumUtils.downloadOrSaveFile(b64, filenameXlsx, mimeXlsx);
      } else {
        XLSX.writeFile(wb, filenameXlsx);
      }
      showToast('Excel template saved: ' + filenameXlsx, 'success');
    } else {
      const csv = headers.join(',') + '\n';
      const b64 = btoa(unescape(encodeURIComponent(csv)));
      if (typeof SkillSumUtils !== 'undefined' && SkillSumUtils.downloadOrSaveFile) {
        SkillSumUtils.downloadOrSaveFile(b64, filenameCsv, 'text/csv');
      } else {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', filenameCsv);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      showToast('CSV template saved: ' + filenameCsv, 'success');
    }
  }

  /**
   * Bulk Export Students from Directory (Excel or CSV)
   */
  function exportStudents(format = 'excel') {
    if (!state.students || state.students.length === 0) {
      showToast('No student records available to export.', 'warning');
      return;
    }

    const headers = [
      'Enrollment / PRN',
      'Full Name',
      'Email Address',
      'Phone Number',
      'Class / Department',
      'Semester / Batch',
      'Campus / Branch',
      'Enrollment Date',
      'Status'
    ];

    const rows = state.students.map(s => [
      s.rollNo || '',
      s.name || '',
      s.email || '',
      s.phone || '',
      s.class || s.classId || s.department || '',
      s.batch || '',
      s.branch || 'Main Campus',
      s.enrollmentDate || '',
      s.status || 'active'
    ]);

    const dateStr = getLocalDateString();
    const filenameXlsx = `SkillSum_Students_Directory_${dateStr}.xlsx`;
    const filenameCsv = `SkillSum_Students_Directory_${dateStr}.csv`;
    const mimeXlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

    if (format === 'excel' && typeof XLSX !== 'undefined') {
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws['!cols'] = [
        { wch: 20 },
        { wch: 26 },
        { wch: 28 },
        { wch: 18 },
        { wch: 22 },
        { wch: 18 },
        { wch: 20 },
        { wch: 16 },
        { wch: 12 }
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Students');
      const b64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      SkillSumUtils.downloadOrSaveFile(b64, filenameXlsx, mimeXlsx);
      showToast(`Exported ${state.students.length} students to ${filenameXlsx}`, 'success');
    } else {
      let csv = headers.join(',') + '\n';
      rows.forEach(r => {
        csv += r.map(c => SkillSumUtils.escapeCSV(String(c))).join(',') + '\n';
      });
      const b64 = btoa(unescape(encodeURIComponent(csv)));
      SkillSumUtils.downloadOrSaveFile(b64, filenameCsv, 'text/csv;charset=utf-8;');
      showToast(`Exported ${state.students.length} students to ${filenameCsv}`, 'success');
    }
  }

  function openImportModal() {
    resetImportModal();
    openModal('import-modal');
  }

  function resetImportModal() {
    pendingImportRecords = [];
    pendingImportFileName = '';
    const fileInput = document.getElementById('import-file-input');
    if (fileInput) fileInput.value = '';
    const previewContainer = document.getElementById('import-preview-container');
    if (previewContainer) previewContainer.style.display = 'none';
    const dropzone = document.getElementById('import-dropzone');
    if (dropzone) dropzone.style.display = 'block';
    const loader = document.getElementById('import-loader');
    if (loader) loader.style.display = 'none';
    const btnConfirm = document.getElementById('btn-import-confirm');
    if (btnConfirm) btnConfirm.style.display = 'none';
    const btnReset = document.getElementById('btn-import-reset');
    if (btnReset) btnReset.style.display = 'none';
    const tbody = document.getElementById('import-preview-tbody');
    if (tbody) tbody.innerHTML = '';
    const badges = document.getElementById('import-summary-badges');
    if (badges) badges.innerHTML = '';
  }

  function parseCsvRecords(text) {
    if (!text) return [];
    const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
    if (lines.length < 2) return [];

    const headers = parseCsvLine(lines[0]);
    const records = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCsvLine(lines[i]);
      if (values.every(v => !v || v.trim().length === 0)) continue;
      const rowObj = {};
      headers.forEach((h, idx) => {
        rowObj[h] = values[idx] || '';
      });
      records.push(rowObj);
    }
    return records;
  }

  function parseCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  }

  function handleBulkImportFile(file) {
    if (!file) return;
    const rawName = file.name || '';
    const lowerName = rawName.toLowerCase();
    const mime = (file.type || '').toLowerCase();
    const isXlsx = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls') || mime.includes('sheet') || mime.includes('excel');
    const isCsv = lowerName.endsWith('.csv') || mime.includes('csv') || mime === 'text/plain';

    let treatAsXlsx = isXlsx;
    let treatAsCsv = isCsv;
    if (!treatAsXlsx && !treatAsCsv) {
      if (file.size > 0 && typeof XLSX !== 'undefined') {
        treatAsXlsx = true;
      } else if (file.size > 0) {
        treatAsCsv = true;
      } else {
        showToast('Empty or unsupported file format (' + (rawName || 'unknown') + '). Please upload a .xlsx or .csv file.', 'error');
        return;
      }
    }

    const dropzone = document.getElementById('import-dropzone');
    const loader = document.getElementById('import-loader');
    if (dropzone) dropzone.style.display = 'none';
    if (loader) loader.style.display = 'block';

    pendingImportFileName = rawName || (treatAsXlsx ? 'students_import.xlsx' : 'students_import.csv');

    const reader = new FileReader();
    reader.onload = function(evt) {
      try {
        let rawRows = [];
        if (treatAsCsv) {
          const text = evt.target.result;
          rawRows = parseCsvRecords(text);
        } else {
          try {
            if (typeof XLSX === 'undefined') {
              throw new Error('XLSX library not loaded.');
            }
            const data = new Uint8Array(evt.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
              throw new Error('The Excel workbook contains no sheets.');
            }
            const sheet = workbook.Sheets[workbook.SheetNames[0]];
            rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
          } catch (xlsxErr) {
            try {
              const decoder = new TextDecoder('utf-8');
              const text = decoder.decode(evt.target.result);
              rawRows = parseCsvRecords(text);
            } catch (decErr) {
              throw xlsxErr;
            }
          }
        }

        if (!rawRows || rawRows.length === 0) {
          if (loader) loader.style.display = 'none';
          if (dropzone) dropzone.style.display = 'block';
          showToast('The uploaded file is empty. Please add student records below the template headings.', 'error');
          return;
        }

        validateAndPreviewImportRows(rawRows);
      } catch (err) {
        if (loader) loader.style.display = 'none';
        if (dropzone) dropzone.style.display = 'block';
        showToast('Error reading file: ' + err.message, 'error');
      }
    };

    if (treatAsCsv) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  }

  // Alias for backward compatibility
  function handleBulkImport(file) {
    handleBulkImportFile(file);
  }

  function validateAndPreviewImportRows(rawRows) {
    pendingImportRecords = [];
    const seenInFile = new Map();
    const existingMap = new Map();
    state.students.forEach(s => {
      if (s.rollNo) existingMap.set(String(s.rollNo).trim().toLowerCase(), s);
    });

    rawRows.forEach((row, idx) => {
      const rowNum = idx + 2;
      const normRow = {};
      if (row && typeof row === 'object') {
        Object.keys(row).forEach(k => {
          normRow[String(k).trim().toLowerCase()] = row[k];
        });
      }

      const prn = String(
        row['Enrollment / PRN'] || row['Enrollment'] || row['PRN'] ||
        row['Roll No'] || row['RollNo'] || row['Student ID'] || row['ID'] || row['rollNo'] ||
        normRow['enrollment / prn'] || normRow['enrollment'] || normRow['prn'] ||
        normRow['roll no'] || normRow['rollno'] || normRow['student id'] || normRow['id'] ||
        normRow['roll number'] || normRow['roll_no'] || ''
      ).trim();

      const name = String(
        row['Full Name'] || row['Name'] || row['Student Name'] || row['name'] ||
        normRow['full name'] || normRow['name'] || normRow['student name'] || normRow['student_name'] || ''
      ).trim();

      const email = String(
        row['Email Address'] || row['Email'] || row['email'] ||
        normRow['email address'] || normRow['email'] || normRow['email_address'] || ''
      ).trim();

      const phone = String(
        row['Phone Number'] || row['Phone'] || row['Mobile'] || row['phone'] ||
        normRow['phone number'] || normRow['phone'] || normRow['mobile'] || normRow['contact'] || normRow['phone_number'] || ''
      ).trim();

      const grade = String(
        row['Department / Grade'] || row['Class / Grade'] || row['Class'] ||
        row['Grade'] || row['Department'] || row['classId'] ||
        normRow['department / grade'] || normRow['class / grade'] || normRow['class'] ||
        normRow['grade'] || normRow['department'] || normRow['classid'] || normRow['class_id'] || ''
      ).trim();

      const batch = String(
        row['Semester / Course / Batch'] || row['Batch / Section'] ||
        row['Batch'] || row['Semester'] || row['Course'] || row['batch'] ||
        normRow['semester / course / batch'] || normRow['batch / section'] ||
        normRow['batch'] || normRow['semester'] || normRow['course'] || normRow['section'] || ''
      ).trim();

      const stream = String(
        row['Department / Stream'] || row['Stream'] || row['Department'] || row['dept'] ||
        normRow['department / stream'] || normRow['stream'] || normRow['dept'] || ''
      ).trim();

      const errors = [];
      if (!prn) {
        errors.push('Missing Enrollment / PRN (Required)');
      } else {
        const lowerPrn = prn.toLowerCase();
        if (seenInFile.has(lowerPrn)) {
          errors.push(`Duplicate PRN in file (first seen on Row ${seenInFile.get(lowerPrn)})`);
        } else {
          seenInFile.set(lowerPrn, rowNum);
        }

        if (existingMap.has(lowerPrn)) {
          errors.push(`PRN '${prn}' already exists in workspace (${existingMap.get(lowerPrn).name})`);
        }
      }

      if (!name) {
        errors.push('Missing Full Name (Required)');
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push('Invalid Email Address format');
      }

      const isValid = errors.length === 0;

      pendingImportRecords.push({
        rowNum,
        prn,
        name,
        email,
        phone,
        grade: grade || 'General',
        batch: batch || 'General',
        stream: stream || grade || 'General',
        isValid,
        errors
      });
    });

    renderImportPreview();
  }

  function renderImportPreview() {
    const loader = document.getElementById('import-loader');
    if (loader) loader.style.display = 'none';

    const previewContainer = document.getElementById('import-preview-container');
    if (previewContainer) previewContainer.style.display = 'block';

    const fileLabel = document.getElementById('import-file-name');
    if (fileLabel) fileLabel.textContent = `Source: ${pendingImportFileName}`;

    const totalRows = pendingImportRecords.length;
    const validRows = pendingImportRecords.filter(r => r.isValid);
    const invalidRows = pendingImportRecords.filter(r => !r.isValid);

    const badges = document.getElementById('import-summary-badges');
    if (badges) {
      badges.innerHTML = `
        <span class="badge" style="background: #475569; color: #fff; font-size: 0.8rem; padding: 5px 10px;">
          <i class="fas fa-list"></i> Total: ${totalRows} Rows
        </span>
        <span class="badge" style="background: #059669; color: #fff; font-size: 0.8rem; padding: 5px 10px;">
          <i class="fas fa-check-circle"></i> Valid: ${validRows.length}
        </span>
        ${invalidRows.length > 0 ? `
          <span class="badge" style="background: #dc2626; color: #fff; font-size: 0.8rem; padding: 5px 10px;">
            <i class="fas fa-exclamation-triangle"></i> Issues: ${invalidRows.length}
          </span>
        ` : ''}
      `;
    }

    const tbody = document.getElementById('import-preview-tbody');
    if (tbody) {
      tbody.innerHTML = '';
      pendingImportRecords.forEach(r => {
        const tr = document.createElement('tr');
        if (!r.isValid) {
          tr.style.background = 'rgba(254, 226, 226, 0.35)';
        }
        tr.innerHTML = `
          <td style="text-align: center; font-weight: 600; color: var(--text-muted);">${r.rowNum}</td>
          <td style="text-align: center;">
            ${r.isValid
              ? '<span class="badge" style="background: #059669; color: #fff; font-size: 0.72rem; padding: 3px 7px;"><i class="fas fa-check"></i> Valid</span>'
              : '<span class="badge" style="background: #dc2626; color: #fff; font-size: 0.72rem; padding: 3px 7px;"><i class="fas fa-times"></i> Invalid</span>'}
          </td>
          <td style="font-weight: 600; ${!r.prn ? 'color: #dc2626;' : ''}">${escapeHTML(r.prn || '(Missing)')}</td>
          <td style="${!r.name ? 'color: #dc2626;' : ''}">${escapeHTML(r.name || '(Missing)')}</td>
          <td>${escapeHTML(r.email || '-')}</td>
          <td>${escapeHTML(r.phone || '-')}</td>
          <td>${escapeHTML(r.grade || 'General')}</td>
          <td>${escapeHTML(r.batch || '-')}</td>
          <td>${escapeHTML(r.stream || '-')}</td>
          <td>
            ${r.errors.length > 0
              ? `<span style="color: #dc2626; font-size: 0.78rem; font-weight: 600;"><i class="fas fa-exclamation-circle"></i> ${escapeHTML(r.errors.join('; '))}</span>`
              : '<span style="color: #059669; font-size: 0.78rem;"><i class="fas fa-check"></i> Ready to import</span>'}
          </td>
        `;
        tbody.appendChild(tr);
      });
    }

    const btnConfirm = document.getElementById('btn-import-confirm');
    const countSpan = document.getElementById('import-valid-count');
    if (countSpan) countSpan.textContent = validRows.length;
    if (btnConfirm) {
      btnConfirm.style.display = 'inline-flex';
      if (validRows.length === 0) {
        btnConfirm.setAttribute('disabled', 'true');
        btnConfirm.style.opacity = '0.5';
        btnConfirm.style.cursor = 'not-allowed';
      } else {
        btnConfirm.removeAttribute('disabled');
        btnConfirm.style.opacity = '1';
        btnConfirm.style.cursor = 'pointer';
      }
    }

    const btnReset = document.getElementById('btn-import-reset');
    if (btnReset) btnReset.style.display = 'inline-flex';
  }

  async function confirmBulkImport() {
    const validRows = pendingImportRecords.filter(r => r.isValid);
    if (validRows.length === 0) {
      showToast('No valid student records to import.', 'error');
      return;
    }

    const btnConfirm = document.getElementById('btn-import-confirm');
    if (btnConfirm) {
      btnConfirm.disabled = true;
      btnConfirm.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving to Firebase...';
    }

    const newStudents = validRows.map(r => ({
      id: 'stud_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      rollNo: r.prn,
      name: r.name,
      email: r.email,
      phone: r.phone,
      classId: r.grade || 'General',
      class: r.grade || 'General',
      batch: r.batch || 'General',
      department: r.stream || r.grade || 'General',
      branch: 'Main Campus',
      enrollmentDate: new Date().toISOString().split('T')[0],
      status: 'active'
    }));

    state.students = state.students.concat(newStudents);

    try {
      await commitState('Bulk Students Imported', `Imported ${newStudents.length} students from ${pendingImportFileName}`);
      closeModal('import-modal');
      populateClassDropdowns();
      renderStudentsView();
      renderAttendanceView();
      updateDashboardStats();
      showToast(`Successfully imported ${newStudents.length} student records!`, 'success');
    } catch (err) {
      showToast('Failed to save to Firebase: ' + err.message, 'error');
      if (btnConfirm) {
        btnConfirm.disabled = false;
        btnConfirm.innerHTML = `<i class="fas fa-check"></i> Confirm &amp; Import (${validRows.length} Students)`;
      }
    }
  }

  // =========================================================================
  // View 4: Advanced Reports & Analytics
  // =========================================================================
  function getReportFilters() {
    const type = document.getElementById('rep-type-select')?.value || 'daily';
    const startDate = document.getElementById('rep-start-date')?.value || getLocalDateString();
    const endDate = document.getElementById('rep-end-date')?.value || startDate;
    const classId = document.getElementById('rep-class-filter')?.value || 'all';
    const branch = document.getElementById('rep-branch-filter')?.value || 'all';
    const memberRoll = document.getElementById('rep-member-search')?.value || '';
    return { type, startDate, endDate, classId, branch, memberRoll };
  }

  function renderReportsView() {
    generateAndDisplayReport();
  }

  function generateAndDisplayReport() {
    const filters = getReportFilters();
    const previewContainer = document.getElementById('report-preview-container');
    if (!previewContainer) return;

    const data = SkillSumReports.generateReportDataset(filters.type, state.students, state.attendance, filters.startDate, filters.endDate, {
      threshold: state.settings.lowAttendanceThreshold,
      classId: filters.classId,
      branch: filters.branch,
      memberRoll: filters.memberRoll
    });

    if (!data || data.length === 0) {
      previewContainer.innerHTML = `
        <div style="padding: 40px 20px; text-align: center; color: var(--text-light);">
          <i class="fas fa-chart-pie" style="font-size: 2.2rem; margin-bottom: 12px; display: block; color: var(--text-muted);"></i>
          <div style="font-weight: 600; font-size: 1rem; color: var(--text-main); margin-bottom: 4px;">No Attendance Records Found</div>
          <div style="font-size: 0.85rem;">No records match ${escapeHTML(filters.type.toUpperCase())} for ${escapeHTML(filters.startDate)}${filters.startDate !== filters.endDate ? ' to ' + escapeHTML(filters.endDate) : ''}.</div>
          <div style="font-size: 0.8rem; margin-top: 8px; color: var(--text-muted);">Mark and save attendance, or broaden your branch/class filters.</div>
        </div>
      `;
      return;
    }

    // Compute Summary Totals for the Report Banner
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    let totalHalfDay = 0;
    let totalLeave = 0;
    let totalWfh = 0;
    let sumPercentage = 0;
    let percentageCount = 0;

    data.forEach(row => {
      // Periodic summaries
      if (row.present !== undefined) totalPresent += Number(row.present) || 0;
      if (row.presentCount !== undefined) totalPresent += Number(row.presentCount) || 0;
      if (row.absent !== undefined) totalAbsent += Number(row.absent) || 0;
      if (row.absentCount !== undefined) totalAbsent += Number(row.absentCount) || 0;
      if (row.late !== undefined) totalLate += Number(row.late) || 0;
      if (row.lateCount !== undefined) totalLate += Number(row.lateCount) || 0;
      if (row.halfDay !== undefined) totalHalfDay += Number(row.halfDay) || 0;
      if (row.leaves !== undefined) totalLeave += Number(row.leaves) || 0;
      if (row.wfh !== undefined) totalWfh += Number(row.wfh) || 0;
      if (row.wfhCount !== undefined) totalWfh += Number(row.wfhCount) || 0;

      // Daily row status
      if (row.status) {
        const st = String(row.status).toLowerCase();
        if (st.includes('present')) totalPresent++;
        if (st.includes('absent')) totalAbsent++;
        if (st.includes('late')) totalLate++;
        if (st.includes('halfday')) totalHalfDay++;
        if (st.includes('leave')) totalLeave++;
        if (st.includes('wfh')) totalWfh++;
      } else if (row.morning) {
        const m = String(row.morning).toLowerCase();
        if (m === 'present') totalPresent++;
        else if (m === 'absent') totalAbsent++;
        else if (m === 'late') totalLate++;
        else if (m === 'halfday') totalHalfDay++;
        else if (m === 'leave') totalLeave++;
        else if (m === 'wfh') totalWfh++;
      }

      if (row.turnoutRate) {
        const p = parseFloat(row.turnoutRate);
        if (!isNaN(p)) { sumPercentage += p; percentageCount++; }
      } else if (row.percentage) {
        const p = parseFloat(row.percentage);
        if (!isNaN(p)) { sumPercentage += p; percentageCount++; }
      } else if (row.turnoutPercentage) {
        const p = parseFloat(row.turnoutPercentage);
        if (!isNaN(p)) { sumPercentage += p; percentageCount++; }
      }
    });

    const avgTurnout = percentageCount > 0 ? Math.round(sumPercentage / percentageCount) : (
      (totalPresent + totalWfh + totalAbsent + totalLate + totalHalfDay + totalLeave) > 0
        ? Math.round(((totalPresent + totalWfh + (totalLate * 0.8) + (totalHalfDay * 0.5)) / (totalPresent + totalWfh + totalAbsent + totalLate + totalHalfDay + totalLeave)) * 100)
        : 0
    );

    const summaryCardsHtml = `
      <div class="report-summary-strip" style="display: flex; gap: 10px; flex-wrap: wrap; padding: 14px 18px; background: var(--bg-muted); border-bottom: 1px solid var(--border-color);">
        <div class="report-stat-pill" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 12px; display: flex; align-items: center; gap: 8px;">
          <i class="fas fa-list-ol" style="color: var(--primary-600);"></i>
          <span style="font-size: 0.78rem; color: var(--text-muted);">Rows:</span>
          <strong style="font-size: 0.88rem; color: var(--text-main);">${data.length}</strong>
        </div>
        <div class="report-stat-pill" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 12px; display: flex; align-items: center; gap: 8px;">
          <i class="fas fa-user-check" style="color: var(--status-present);"></i>
          <span style="font-size: 0.78rem; color: var(--text-muted);">Present:</span>
          <strong style="font-size: 0.88rem; color: var(--status-present);">${totalPresent}</strong>
        </div>
        <div class="report-stat-pill" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 12px; display: flex; align-items: center; gap: 8px;">
          <i class="fas fa-user-times" style="color: var(--status-absent);"></i>
          <span style="font-size: 0.78rem; color: var(--text-muted);">Absent:</span>
          <strong style="font-size: 0.88rem; color: var(--status-absent);">${totalAbsent}</strong>
        </div>
        <div class="report-stat-pill" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 12px; display: flex; align-items: center; gap: 8px;">
          <i class="fas fa-clock" style="color: var(--status-late);"></i>
          <span style="font-size: 0.78rem; color: var(--text-muted);">Late:</span>
          <strong style="font-size: 0.88rem; color: var(--status-late);">${totalLate}</strong>
        </div>
        ${totalHalfDay > 0 ? `
        <div class="report-stat-pill" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 12px; display: flex; align-items: center; gap: 8px;">
          <i class="fas fa-adjust" style="color: var(--status-halfday);"></i>
          <span style="font-size: 0.78rem; color: var(--text-muted);">Half Day:</span>
          <strong style="font-size: 0.88rem; color: var(--status-halfday);">${totalHalfDay}</strong>
        </div>` : ''}
        ${totalLeave > 0 ? `
        <div class="report-stat-pill" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 12px; display: flex; align-items: center; gap: 8px;">
          <i class="fas fa-calendar-minus" style="color: var(--status-leave);"></i>
          <span style="font-size: 0.78rem; color: var(--text-muted);">Leave:</span>
          <strong style="font-size: 0.88rem; color: var(--status-leave);">${totalLeave}</strong>
        </div>` : ''}
        ${totalWfh > 0 ? `
        <div class="report-stat-pill" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 12px; display: flex; align-items: center; gap: 8px;">
          <i class="fas fa-laptop-house" style="color: #0284c7;"></i>
          <span style="font-size: 0.78rem; color: var(--text-muted);">WFH:</span>
          <strong style="font-size: 0.88rem; color: #0284c7;">${totalWfh}</strong>
        </div>` : ''}
        <div class="report-stat-pill" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 6px; padding: 6px 12px; display: flex; align-items: center; gap: 8px; margin-left: auto;">
          <i class="fas fa-chart-line" style="color: var(--primary-600);"></i>
          <span style="font-size: 0.78rem; color: var(--text-muted);">Turnout Rate:</span>
          <strong style="font-size: 0.88rem; color: ${avgTurnout >= 75 ? 'var(--status-present)' : 'var(--status-late)'};">${avgTurnout}%</strong>
        </div>
      </div>
    `;

    const columnLabels = {
      date: 'Date',
      period: 'Period',
      rollNo: 'Enrollment / PRN',
      name: 'Full Name',
      branch: 'Branch / Campus',
      classId: 'Department / Grade',
      groupName: 'Group / Class',
      batchOrSection: 'Batch / Section',
      enrolledCount: 'Enrolled Members',
      totalMembers: 'Total Members',
      members: 'Members',
      totalSessions: 'Total Sessions',
      sessions: 'Sessions',
      status: 'Status',
      morning: 'Morning',
      morningStatus: 'Morning Status',
      morningTime: 'Morning In-Time',
      evening: 'Evening',
      eveningStatus: 'Evening Status',
      eveningTime: 'Evening Out-Time',
      session: 'Session',
      time: 'Logged Time',
      present: 'Present',
      presentCount: 'Present Count',
      absent: 'Absent',
      absentCount: 'Absent Count',
      late: 'Late',
      lateCount: 'Late Count',
      halfDay: 'Half Day',
      leaves: 'Leaves',
      wfh: 'Remote / WFH',
      wfhCount: 'WFH Count',
      turnoutRate: 'Turnout Rate',
      turnoutPercentage: 'Turnout Rate',
      percentage: 'Attendance %',
      verifiedOffSite: 'Remote Verified'
    };

    function renderCellBadge(key, val) {
      if (val === null || val === undefined) return '-';
      const strVal = String(val);
      const lower = strVal.toLowerCase();
      if (['status', 'morning', 'evening', 'morningStatus', 'eveningStatus'].includes(key)) {
        if (lower === 'present') return `<span class="badge badge-present">PRESENT</span>`;
        if (lower === 'absent') return `<span class="badge badge-absent">ABSENT</span>`;
        if (lower === 'late') return `<span class="badge badge-late">LATE</span>`;
        if (lower === 'halfday') return `<span class="badge badge-halfday">HALF DAY</span>`;
        if (lower === 'leave') return `<span class="badge badge-leave">LEAVE</span>`;
        if (lower === 'wfh') return `<span class="badge badge-wfh">WFH</span>`;
        if (lower === 'not marked' || lower === '-') return `<span class="badge badge-neutral">NOT MARKED</span>`;
      }
      if (key === 'turnoutRate' || key === 'percentage' || key === 'turnoutPercentage') {
        const pctNum = parseFloat(strVal);
        const col = pctNum >= 75 ? 'var(--status-present)' : (pctNum > 0 ? 'var(--status-late)' : 'var(--status-absent)');
        return `<strong style="color: ${col}; font-weight: 700;">${escapeHTML(strVal)}</strong>`;
      }
      return escapeHTML(strVal);
    }

    const headers = Object.keys(data[0]);
    let headersHtml = headers.map(h => `<th>${escapeHTML(columnLabels[h] || h)}</th>`).join('');
    let rowsHtml = data.map(row => {
      const cells = headers.map(h => `<td>${renderCellBadge(h, row[h])}</td>`).join('');
      return `<tr>${cells}</tr>`;
    }).join('');

    previewContainer.innerHTML = `
      ${summaryCardsHtml}
      <table class="app-table">
        <thead><tr>${headersHtml}</tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
  }

  function exportReport(format) {
    const filters = getReportFilters();

    const data = SkillSumReports.generateReportDataset(filters.type, state.students, state.attendance, filters.startDate, filters.endDate, {
      threshold: state.settings.lowAttendanceThreshold,
      classId: filters.classId,
      branch: filters.branch,
      memberRoll: filters.memberRoll
    });

    const reportTitle = `${filters.type.toUpperCase()} Attendance Report`;
    if (format === 'excel') {
      SkillSumReports.exportToExcel(data, reportTitle, filters.startDate, filters.endDate);
    } else if (format === 'csv') {
      SkillSumReports.exportToCSV(data, reportTitle, filters.startDate, filters.endDate);
    } else if (format === 'pdf') {
      SkillSumReports.exportToPDF(data, reportTitle, filters.startDate, filters.endDate, state.settings.instituteName);
    } else if (format === 'print') {
      window.print();
    }
  }

  // =========================================================================
  // View 5: Attendance Calendar View
  // =========================================================================
  function renderCalendarView() {
    const grid = document.getElementById('calendar-month-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Previous month filler days
    for (let x = 0; x < firstDayIndex; x++) {
      const emptyCard = document.createElement('div');
      emptyCard.className = 'calendar-day-card other-month';
      grid.appendChild(emptyCard);
    }

    for (let day = 1; day <= totalDays; day++) {
      const card = document.createElement('div');
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isToday = dateStr === now.toISOString().split('T')[0];
      card.className = `calendar-day-card ${isToday ? 'today' : ''}`;

      // Calculate Day attendance summary
      let pres = 0;
      let total = state.students.length;
      const rec = state.attendance[dateStr] || {};
      state.students.forEach(s => {
        if (rec[s.rollNo] && (rec[s.rollNo].morning === 'present' || rec[s.rollNo].evening === 'present')) pres++;
      });
      const pct = total > 0 ? Math.round((pres / total) * 100) : 0;

      // Check Holiday
      const holiday = state.holidays.find(h => h.date === dateStr);

      card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span class="calendar-day-number">${day}</span>
          ${holiday ? `<span class="badge badge-leave" style="font-size: 0.62rem;">${holiday.title}</span>` : ''}
        </div>
        <div class="calendar-day-stats">
          <span style="color: ${pct >= 75 ? 'var(--status-present)' : (pct > 0 ? 'var(--status-late)' : 'var(--text-light)')};">
            ${pres}/${total} (${pct}%)
          </span>
        </div>
      `;

      card.addEventListener('click', () => {
        if (dom.attDateInput) dom.attDateInput.value = dateStr;
        switchView('attendance');
      });

      grid.appendChild(card);
    }
  }

  // =========================================================================
  // View 6: Leaves & Holidays
  // =========================================================================
  function renderLeavesAndHolidaysView() {
    // Render Leaves Table
    const leavesBody = document.getElementById('leaves-table-body');
    if (leavesBody) {
      leavesBody.innerHTML = '';
      if (state.leaves.length === 0) {
        leavesBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-light); padding: 18px;">No leave applications found.</td></tr>';
      } else {
        state.leaves.forEach((l, idx) => {
          const student = state.students.find(s => s.rollNo === l.studentRoll) || { name: 'Unknown' };
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${escapeHTML(l.studentRoll)}</td>
            <td>${escapeHTML(student.name)}</td>
            <td>${escapeHTML(l.startDate)} to ${escapeHTML(l.endDate)}</td>
            <td>${escapeHTML(l.reason || 'Personal')}</td>
            <td><span class="badge ${l.status === 'approved' ? 'badge-present' : (l.status === 'rejected' ? 'badge-absent' : 'badge-late')}">${escapeHTML(l.status)}</span></td>
            <td>
              ${l.status === 'pending' ? `
                <button class="btn btn-sm btn-success" onclick="SkillSumApp.updateLeaveStatus(${idx}, 'approved')">Approve</button>
                <button class="btn btn-sm btn-danger" onclick="SkillSumApp.updateLeaveStatus(${idx}, 'rejected')">Reject</button>
              ` : '<span style="color: var(--text-light); font-size: 0.8rem;">Processed</span>'}
            </td>
          `;
          leavesBody.appendChild(tr);
        });
      }
    }

    // Render Holidays List
    const holidayList = document.getElementById('holidays-list-container');
    if (holidayList) {
      holidayList.innerHTML = '';
      state.holidays.forEach((h, idx) => {
        const item = document.createElement('div');
        item.style.display = 'flex';
        item.style.alignItems = 'center';
        item.style.justifyContent = 'space-between';
        item.style.padding = '10px 14px';
        item.style.border = '1px solid var(--border-light)';
        item.style.borderRadius = 'var(--radius-md)';
        item.style.marginBottom = '8px';
        item.innerHTML = `
          <div>
            <strong>${escapeHTML(h.title)}</strong>
            <div style="font-size: 0.78rem; color: var(--text-light);">${escapeHTML(h.date)} (${escapeHTML(h.type || 'Holiday')})</div>
          </div>
          <button class="btn btn-sm btn-icon-only btn-secondary" onclick="SkillSumApp.deleteHoliday(${idx})">
            <i class="fas fa-trash"></i>
          </button>
        `;
        holidayList.appendChild(item);
      });
    }
  }

  function addLeaveApplication() {
    const roll = document.getElementById('leave-input-roll').value.trim();
    const start = document.getElementById('leave-input-start').value;
    const end = document.getElementById('leave-input-end').value;
    const reason = document.getElementById('leave-input-reason').value.trim();

    if (!roll || !start || !end) {
      showToast('Please fill all required leave fields.', 'error');
      return;
    }

    state.leaves.push({
      id: 'LV-' + Date.now(),
      studentRoll: roll,
      startDate: start,
      endDate: end,
      reason,
      status: 'approved', // Auto approved in admin console
      appliedAt: new Date().toISOString()
    });

    // Automatically mark attendance as leave for those dates
    let cur = new Date(start);
    const stop = new Date(end);
    while (cur <= stop) {
      const d = cur.toISOString().split('T')[0];
      if (!state.attendance[d]) state.attendance[d] = {};
      if (!state.attendance[d][roll]) state.attendance[d][roll] = {};
      state.attendance[d][roll].morning = 'leave';
      state.attendance[d][roll].evening = 'leave';
      cur.setDate(cur.getDate() + 1);
    }

    commitState('Leave Application Approved', `Roll: ${roll}, Range: ${start} - ${end}`);
    closeModal('leave-modal');
    renderLeavesAndHolidaysView();
    updateDashboardStats();
    showToast('Leave recorded successfully.', 'success');
  }

  function updateLeaveStatus(idx, status) {
    if (state.leaves[idx]) {
      state.leaves[idx].status = status;
      commitState(`Leave ${status}`, `ID: ${state.leaves[idx].id}`);
      renderLeavesAndHolidaysView();
      showToast(`Leave status updated to ${status}.`, 'success');
    }
  }

  function addHoliday() {
    const title = document.getElementById('holiday-input-title').value.trim();
    const date = document.getElementById('holiday-input-date').value;
    const type = document.getElementById('holiday-input-type').value;

    if (!title || !date) {
      showToast('Title and date are required.', 'error');
      return;
    }

    state.holidays.push({ title, date, type });
    commitState('Holiday Added', `${title} on ${date}`);
    closeModal('holiday-modal');
    renderLeavesAndHolidaysView();
    renderCalendarView();
    showToast('Holiday added.', 'success');
  }

  function deleteHoliday(idx) {
    state.holidays.splice(idx, 1);
    commitState('Holiday Deleted', `Index: ${idx}`);
    renderLeavesAndHolidaysView();
    renderCalendarView();
  }

  // =========================================================================
  // View 7: System Settings & Backup/Restore
  // =========================================================================
  function renderSettingsView() {
    const instName = document.getElementById('settings-inst-name');
    const acadYear = document.getElementById('settings-acad-year');
    const threshold = document.getElementById('settings-threshold');
    const roleBadge = document.getElementById('settings-role-display');
    const statusBadge = document.getElementById('settings-status-display');

    if (instName) instName.value = state.settings.instituteName || '';
    if (acadYear) acadYear.value = state.settings.academicYear || '';
    if (threshold) threshold.value = state.settings.lowAttendanceThreshold || 75;

    if (roleBadge) roleBadge.textContent = 'Personal Workspace';
    if (statusBadge) {
      statusBadge.textContent = 'Active & Verified';
      statusBadge.style.background = '#059669';
    }

    renderUserApprovals();
  }

  function renderUserApprovals() {
    const accountEl = document.getElementById('account-workspace-info');
    if (!accountEl) return;
    const user = state.currentUser;
    if (user) {
      const profile = state.userProfile;
      const resolvedName = (typeof SkillSumAuth !== 'undefined' && SkillSumAuth.getResolvedDisplayName)
        ? SkillSumAuth.getResolvedDisplayName(user, profile)
        : (user.displayName || user.email);
      accountEl.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;">
          <div style="background: var(--bg-main); padding: 14px 18px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
            <div style="font-size: 0.76rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">Account Name</div>
            <div style="font-size: 1.02rem; font-weight: 700; color: var(--navy-900); margin-top: 4px; word-break: break-all;">${escapeHTML(resolvedName || 'User')}</div>
          </div>
          <div style="background: var(--bg-main); padding: 14px 18px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
            <div style="font-size: 0.76rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">Account Email</div>
            <div style="font-size: 1.02rem; font-weight: 700; color: var(--navy-900); margin-top: 4px; word-break: break-all;">${escapeHTML(user.email || '')}</div>
          </div>
          <div style="background: var(--bg-main); padding: 14px 18px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
            <div style="font-size: 0.76rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">Workspace ID (UID)</div>
            <div style="font-size: 0.88rem; font-family: monospace; color: var(--navy-800); margin-top: 4px; word-break: break-all;">${escapeHTML(user.uid || '')}</div>
          </div>
          <div style="background: var(--bg-main); padding: 14px 18px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
            <div style="font-size: 0.76rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">Workspace Security</div>
            <div style="font-size: 0.95rem; font-weight: 600; color: #059669; margin-top: 4px;"><i class="fas fa-shield-alt"></i> Private &amp; Isolated</div>
          </div>
        </div>
      `;
    } else {
      accountEl.innerHTML = `
        <div style="background: var(--bg-main); padding: 16px 20px; border-radius: var(--radius-md); border: 1px solid var(--border-light);">
          <div style="font-size: 0.95rem; color: var(--text-muted);">
            Please sign in to access your personal cloud workspace.
          </div>
        </div>
      `;
    }
  }

  function approveUser(targetId, newRole) {
    try {
      const requester = state.currentUser || { uid: 'user', role: 'super_admin', email: 'admin@skillsum.in' };
      SkillSumAuth.assignUserRole(requester, targetId, newRole, state.institutionId);
      showToast(`User successfully approved as ${newRole.toUpperCase()}!`, 'success');
      renderUserApprovals();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function rejectUser(targetId) {
    try {
      const registry = SkillSumAuth.getRegistry();
      if (registry[targetId]) {
        registry[targetId].status = 'rejected';
        registry[targetId].role = 'pending';
        if (registry[targetId].email) {
          registry[registry[targetId].email].status = 'rejected';
          registry[registry[targetId].email].role = 'pending';
        }
        localStorage.setItem('skillsum_user_registry', JSON.stringify(registry));
      }
      showToast('User account rejected / suspended.', 'warning');
      renderUserApprovals();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function refreshApprovalStatus() {
    if (!state.currentUser) return;
    showToast('Checking verification status...', 'info');
    try {
      const db = SkillSumDB.getDatabase();
      let dbUser = null;
      if (db) {
        const snap = await db.ref(`users/${state.currentUser.uid}`).once('value');
        dbUser = snap.val();
      }
      const claims = await SkillSumAuth.fetchUserClaims(state.currentUser);
      state.userRole = SkillSumAuth.determineUserRole(state.currentUser, dbUser, claims);
      state.userStatus = SkillSumAuth.determineUserStatus(state.currentUser, dbUser, claims);
      updateHeaderProfile();
      const isBlocked = checkPendingApprovalGate();
      if (!isBlocked && state.userStatus === 'approved') {
        showToast('Account approved! Loading institutional records...', 'success');
        const remoteData = await SkillSumDB.loadUserData(state.currentUser.uid);
        applyLoadedData(remoteData);
        renderAllViews();
      } else {
        showToast('Your account is still awaiting administrator approval.', 'warning');
      }
    } catch (e) {
      showToast('Status check: ' + e.message, 'error');
    }
  }


  async function promptResetPassword() {
    const emailInput = document.getElementById('login-input-email');
    let email = emailInput ? emailInput.value.trim() : '';
    if (!email) {
      email = prompt('Enter your registered Gmail / Email address for password reset:');
    }
    if (!email || !email.trim()) return;

    showToast('Sending password reset email...', 'info');
    await SkillSumAuth.resetPassword(
      email.trim(),
      () => showToast(`Password reset link sent to ${email}. Please check your inbox.`, 'success'),
      (err) => showToast(`Password reset failed: ${err.message}`, 'error')
    );
  }

  function saveSettings() {
    if (state.userRole !== 'super_admin' && state.userRole !== 'admin' && state.userRole !== 'user') {
      showToast('Permission Denied: Only Administrators can modify institution settings.', 'error');
      return;
    }
    const instName = document.getElementById('settings-inst-name').value.trim();
    const acadYear = document.getElementById('settings-acad-year').value.trim();
    const threshold = parseInt(document.getElementById('settings-threshold').value) || 75;

    state.settings.instituteName = instName;
    state.settings.academicYear = acadYear;
    state.settings.lowAttendanceThreshold = threshold;

    commitState('Settings Updated', `Institute: ${instName}, Academic Year: ${acadYear}`);
    showToast('Institution settings saved successfully!', 'success');
  }

  function backupDatabase() {
    SkillSumDB.createBackup({
      students: state.students,
      attendance: state.attendance,
      leaves: state.leaves,
      holidays: state.holidays,
      settings: state.settings,
      auditLogs: state.auditLogs,
      branches: state.branches,
      departments: state.departments,
      groups: state.groups,
      shifts: state.shifts,
      lockedDates: state.lockedDates,
      orgType: state.orgType || 'school'
    });
    showToast('Database backup downloaded.', 'success');
  }

  function restoreDatabase(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function(evt) {
      try {
        const parsed = JSON.parse(evt.target.result);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('File does not contain a valid JSON backup object.');
        }

        const hasValidKeys = (
          Array.isArray(parsed.students) ||
          (parsed.attendance && typeof parsed.attendance === 'object') ||
          (parsed.settings && typeof parsed.settings === 'object') ||
          Array.isArray(parsed.branches) ||
          Array.isArray(parsed.departments)
        );
        if (!hasValidKeys) {
          throw new Error('The selected file does not contain recognized SkillSum database structures (students, attendance, settings).');
        }

        const studentCount = Array.isArray(parsed.students) ? parsed.students.length : 0;
        const confirmMsg = `Restoring will replace current institutional records with the backup file "${file.name || 'backup.json'}" (${studentCount} student records found). This change will be saved to your account. Proceed?`;

        if (confirm(confirmMsg)) {
          applyLoadedData(parsed);
          await commitState('Database Restored', `Restored from file: ${file.name || 'backup.json'}`);
          renderAllViews();
          showToast(`Database restored successfully with ${studentCount} students!`, 'success');
        }
      } catch (err) {
        showToast('Invalid backup file: ' + err.message, 'error');
      } finally {
        const input = document.getElementById('restore-file-input');
        if (input) input.value = '';
      }
    };
    reader.readAsText(file);
  }

  // =========================================================================
  // Complete Account & Profile Management
  // =========================================================================
  let pendingAvatarDataUrl = null;

  function getUserInitials(nameOrEmail) {
    if (!nameOrEmail) return 'U';
    const clean = String(nameOrEmail).trim();
    if (clean.includes('@')) return clean.charAt(0).toUpperCase();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function renderProfileView() {
    const user = state.currentUser || (SkillSumDB.getAuth() ? SkillSumDB.getAuth().currentUser : null);
    const profile = state.userProfile || {};
    const resolvedName = (typeof SkillSumAuth !== 'undefined' && SkillSumAuth.getResolvedDisplayName)
      ? SkillSumAuth.getResolvedDisplayName(user, profile)
      : (user ? (user.displayName || user.email) : 'User');

    const email = (user && user.email) || profile.email || 'user@skillsum.in';
    const photoURL = profile.photoURL || (user && user.photoURL);
    const phone = profile.phone || '';
    const institute = state.settings.instituteName || profile.instituteName || 'SkillSum Academy';
    const uid = (user && user.uid) || profile.uid || 'local_device';

    // Provider detection
    const isGoogle = user && user.providerData && user.providerData.some(p => p.providerId === 'google.com');

    // Account creation date
    let creationDateStr = 'Active Account';
    if (user && user.metadata && user.metadata.creationTime) {
      try {
        creationDateStr = new Date(user.metadata.creationTime).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      } catch (e) {}
    } else if (profile.createdAt) {
      try {
        creationDateStr = new Date(profile.createdAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      } catch (e) {}
    }

    // Hero Avatar
    const avatarEl = document.getElementById('profile-hero-avatar');
    if (avatarEl) {
      if (photoURL && (photoURL.startsWith('http') || photoURL.startsWith('data:image/'))) {
        avatarEl.innerHTML = `<img src="${escapeHTML(photoURL)}" alt="${escapeHTML(resolvedName)}" class="profile-avatar-img">`;
        avatarEl.style.background = 'transparent';
      } else {
        const initials = getUserInitials(resolvedName || email);
        avatarEl.innerHTML = `<span id="profile-hero-initials">${escapeHTML(initials)}</span>`;
        avatarEl.style.background = 'linear-gradient(135deg, #047857 0%, #10b981 100%)';
        avatarEl.style.color = '#ffffff';
      }
    }

    // Hero Info
    const heroName = document.getElementById('profile-hero-name');
    if (heroName) heroName.textContent = resolvedName;

    const heroEmail = document.getElementById('profile-hero-email');
    if (heroEmail) heroEmail.textContent = email;

    const providerPill = document.getElementById('profile-provider-pill');
    if (providerPill) {
      providerPill.innerHTML = isGoogle
        ? '<i class="fab fa-google" style="color: #ea4335;"></i> Google Account'
        : '<i class="fas fa-envelope" style="color: var(--primary-600);"></i> Email Account';
    }

    const memberPill = document.getElementById('profile-member-since-pill');
    if (memberPill) {
      memberPill.innerHTML = `<i class="fas fa-calendar-alt"></i> Joined ${escapeHTML(creationDateStr)}`;
    }

    const orgPill = document.getElementById('profile-org-pill');
    if (orgPill) {
      orgPill.innerHTML = `<i class="fas fa-university"></i> ${escapeHTML(institute)}`;
    }

    // Card 1: Account Details
    const infoName = document.getElementById('profile-info-fullname');
    if (infoName) infoName.textContent = resolvedName;

    const infoEmail = document.getElementById('profile-info-email');
    if (infoEmail) infoEmail.textContent = email;

    const infoPhone = document.getElementById('profile-info-phone');
    if (infoPhone) infoPhone.textContent = phone || 'Not specified';

    const infoInst = document.getElementById('profile-info-institute');
    if (infoInst) infoInst.textContent = institute;

    const infoUid = document.getElementById('profile-info-uid');
    if (infoUid) infoUid.textContent = uid;
  }

  function openEditProfileModal() {
    const user = state.currentUser || (SkillSumDB.getAuth() ? SkillSumDB.getAuth().currentUser : null);
    const profile = state.userProfile || {};
    const resolvedName = (typeof SkillSumAuth !== 'undefined' && SkillSumAuth.getResolvedDisplayName)
      ? SkillSumAuth.getResolvedDisplayName(user, profile)
      : (user ? (user.displayName || user.email) : '');

    const nameInput = document.getElementById('edit-profile-name');
    if (nameInput) nameInput.value = resolvedName;

    const phoneInput = document.getElementById('edit-profile-phone');
    if (phoneInput) phoneInput.value = profile.phone || '';

    const instInput = document.getElementById('edit-profile-institute');
    if (instInput) instInput.value = state.settings.instituteName || profile.instituteName || '';

    pendingAvatarDataUrl = null;

    // Render Preview Avatar in Modal
    const previewEl = document.getElementById('edit-avatar-preview');
    const photoURL = profile.photoURL || (user && user.photoURL);
    if (previewEl) {
      if (photoURL && (photoURL.startsWith('http') || photoURL.startsWith('data:image/'))) {
        previewEl.innerHTML = `<img src="${escapeHTML(photoURL)}" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
        previewEl.style.background = 'transparent';
      } else {
        const initials = getUserInitials(resolvedName || (user ? user.email : 'U'));
        previewEl.innerHTML = `<span id="edit-avatar-preview-initials">${escapeHTML(initials)}</span>`;
        previewEl.style.background = 'linear-gradient(135deg, #047857 0%, #10b981 100%)';
        previewEl.style.color = '#ffffff';
      }
    }

    openModal('edit-profile-modal');
  }

  /**
   * Compresses and center-crops an uploaded image into a high-density 256x256 WebP/JPEG avatar (<25KB)
   */
  function compressAndCropAvatar(file, maxSize = 256, quality = 0.8) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error('No file selected.'));
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
      const fileType = (file.type || '').toLowerCase();
      if (!validTypes.includes(fileType)) {
        return reject(new Error('Unsupported image format. Please select a JPG, PNG, or WebP photo.'));
      }
      if (file.size > 15 * 1024 * 1024) {
        return reject(new Error('Selected image exceeds 15MB. Please choose a smaller photo.'));
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file from device storage.'));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Unable to decode image data. The file may be corrupted.'));
        img.onload = () => {
          try {
            const minDim = Math.min(img.width, img.height);
            const startX = (img.width - minDim) / 2;
            const startY = (img.height - minDim) / 2;

            const canvas = document.createElement('canvas');
            const targetDim = Math.min(maxSize, minDim);
            canvas.width = targetDim;
            canvas.height = targetDim;

            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, startX, startY, minDim, minDim, 0, 0, targetDim, targetDim);

            let dataUrl = canvas.toDataURL('image/webp', quality);
            if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
              dataUrl = canvas.toDataURL('image/jpeg', quality);
            }
            resolve(dataUrl);
          } catch (err) {
            reject(err);
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleAvatarFileSelect(file) {
    if (!file) return;
    try {
      showToast('Optimizing avatar image...', 'info');
      const dataUrl = await compressAndCropAvatar(file, 256, 0.8);
      pendingAvatarDataUrl = dataUrl;

      // Update Modal Preview
      const previewEl = document.getElementById('edit-avatar-preview');
      if (previewEl) {
        previewEl.innerHTML = `<img src="${dataUrl}" alt="Preview" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
        previewEl.style.background = 'transparent';
      }

      showToast('Photo selected! Tap "Save Changes" to apply.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      const fileInput1 = document.getElementById('profile-avatar-file-input');
      if (fileInput1) fileInput1.value = '';
      const fileInput2 = document.getElementById('profile-avatar-camera-input');
      if (fileInput2) fileInput2.value = '';
    }
  }

  function removeAvatar() {
    pendingAvatarDataUrl = ''; // empty string signals removal
    const name = document.getElementById('edit-profile-name')?.value || 'User';
    const previewEl = document.getElementById('edit-avatar-preview');
    if (previewEl) {
      const initials = getUserInitials(name);
      previewEl.innerHTML = `<span id="edit-avatar-preview-initials">${escapeHTML(initials)}</span>`;
      previewEl.style.background = 'linear-gradient(135deg, #047857 0%, #10b981 100%)';
      previewEl.style.color = '#ffffff';
    }
    showToast('Avatar removed. Tap "Save Changes" to apply.', 'info');
  }

  async function saveProfile() {
    const nameInput = document.getElementById('edit-profile-name');
    const newName = nameInput ? nameInput.value.trim() : '';
    if (!newName) {
      showToast('Please enter your full name.', 'error');
      if (nameInput) nameInput.focus();
      return;
    }

    const phoneInput = document.getElementById('edit-profile-phone');
    const newPhone = phoneInput ? phoneInput.value.trim() : '';

    const instInput = document.getElementById('edit-profile-institute');
    const newInst = instInput ? instInput.value.trim() : '';

    const btnSave = document.getElementById('btn-save-profile');
    if (btnSave) {
      btnSave.disabled = true;
      btnSave.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    }

    try {
      const uid = (state.currentUser && state.currentUser.uid) || (state.userProfile && state.userProfile.uid) || 'local_device';
      const existingProfile = state.userProfile || {};

      let finalPhotoURL = existingProfile.photoURL;
      if (pendingAvatarDataUrl !== null) {
        finalPhotoURL = pendingAvatarDataUrl || null;
      }

      const updatedProfile = await SkillSumAuth.updateProfile(uid, {
        displayName: newName,
        phone: newPhone,
        instituteName: newInst,
        photoURL: finalPhotoURL
      });

      state.userProfile = updatedProfile;
      if (state.currentUser) {
        state.currentUser.displayName = newName;
        state.currentUser.photoURL = finalPhotoURL;
      }

      // If institution name changed, sync settings
      if (newInst && newInst !== state.settings.instituteName) {
        state.settings.instituteName = newInst;
        await commitState('Profile Updated', `Institution name updated to ${newInst}`);
      }

      updateHeaderProfile();
      renderProfileView();
      closeModal('edit-profile-modal');
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast('Failed to save profile: ' + err.message, 'error');
    } finally {
      if (btnSave) {
        btnSave.disabled = false;
        btnSave.innerHTML = '<i class="fas fa-check"></i> Save Changes';
      }
    }
  }

  function openChangePasswordModal() {
    const user = SkillSumDB.getAuth() ? SkillSumDB.getAuth().currentUser : null;
    const isGoogleOnly = user && user.providerData && user.providerData.some(p => p.providerId === 'google.com') && !user.providerData.some(p => p.providerId === 'password');
    if (isGoogleOnly) {
      showToast('Your account is authenticated via Google Sign-In. You can manage your security settings directly in your Google Account.', 'info');
      return;
    }

    const cur = document.getElementById('change-pwd-current');
    if (cur) cur.value = '';
    const nw = document.getElementById('change-pwd-new');
    if (nw) nw.value = '';
    const conf = document.getElementById('change-pwd-confirm');
    if (conf) conf.value = '';

    openModal('change-password-modal');
  }

  async function submitChangePassword() {
    const cur = document.getElementById('change-pwd-current')?.value;
    const nw = document.getElementById('change-pwd-new')?.value;
    const conf = document.getElementById('change-pwd-confirm')?.value;

    if (!cur) {
      showToast('Please enter your current password.', 'error');
      return;
    }
    if (!nw || nw.length < 6) {
      showToast('New password must be at least 6 characters long.', 'error');
      return;
    }
    if (nw !== conf) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }

    const btn = document.getElementById('btn-submit-change-pwd');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...';
    }

    try {
      await SkillSumAuth.changePassword(cur, nw);
      closeModal('change-password-modal');
      showToast('Password updated successfully! Your account is secure.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-lock"></i> Update Password';
      }
    }
  }

  function openUpdateEmailModal() {
    const user = SkillSumDB.getAuth() ? SkillSumDB.getAuth().currentUser : null;
    const isGoogleOnly = user && user.providerData && user.providerData.some(p => p.providerId === 'google.com') && !user.providerData.some(p => p.providerId === 'password');
    if (isGoogleOnly) {
      showToast('Your account is authenticated via Google Sign-In. Email management is handled directly through your Google Account.', 'info');
      return;
    }

    const curEmail = document.getElementById('update-email-current');
    if (curEmail) curEmail.value = (user && user.email) || '';
    const newEmail = document.getElementById('update-email-new');
    if (newEmail) newEmail.value = '';
    const pwd = document.getElementById('update-email-password');
    if (pwd) pwd.value = '';

    openModal('update-email-modal');
  }

  async function submitUpdateEmail() {
    const newEmail = document.getElementById('update-email-new')?.value.trim();
    const pwd = document.getElementById('update-email-password')?.value;

    if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      showToast('Please enter a valid new email address.', 'error');
      return;
    }
    if (!pwd) {
      showToast('Please enter your current password to verify your identity.', 'error');
      return;
    }

    const btn = document.getElementById('btn-submit-update-email');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
    }

    try {
      const res = await SkillSumAuth.updateEmail(newEmail, pwd);
      closeModal('update-email-modal');
      if (res && res.requiresVerification) {
        showToast(`Verification email dispatched to ${newEmail}. Please click the confirmation link to complete the update.`, 'info');
      } else {
        if (state.currentUser) state.currentUser.email = newEmail;
        if (state.userProfile) state.userProfile.email = newEmail;
        updateHeaderProfile();
        renderProfileView();
        showToast('Email address updated successfully!', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-check"></i> Submit Update';
      }
    }
  }

  // =========================================================================
  // Global Search & Navigation Helper
  // =========================================================================
  function handleGlobalSearch(term) {
    if (!term || term.length < 2) return;
    const student = state.students.find(s =>
      s.rollNo.toLowerCase() === term.toLowerCase() ||
      s.name.toLowerCase().includes(term.toLowerCase())
    );
    if (student) {
      openStudentProfile(student.rollNo);
    }
  }

  // =========================================================================
  // UI Helpers: Modals & Toasts
  // =========================================================================
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
  }

  function showToast(message, type = 'success') {
    if (!dom.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-exclamation-circle';
    else if (type === 'warning') icon = 'fa-exclamation-triangle';

    toast.innerHTML = `
      <div class="toast-content">
        <i class="fas ${icon}" style="font-size: 1.1rem;"></i>
        <span>${message}</span>
      </div>
      <button onclick="this.parentElement.remove()" style="background: transparent; border: none; cursor: pointer; color: var(--text-light);"><i class="fas fa-times"></i></button>
    `;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  function updateConnectionStatus() {
    if (!dom.connectionStatus) return;
    const isOnline = navigator.onLine;
    dom.connectionStatus.className = `status-pill ${isOnline ? 'online' : 'offline'}`;
    dom.connectionStatus.innerHTML = `
      <span class="status-indicator-dot"></span>
      <span>${isOnline ? (state.currentUser ? 'Online (Firebase Synced)' : 'Online') : 'Offline (Local Safe)'}</span>
    `;
  }

  function setElText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function toggleNotificationDrawer() {
    if (dom.notificationDrawer) {
      dom.notificationDrawer.classList.toggle('active');
    }
  }

  // PWA Support
  let deferredPrompt;
  // PWA Support

function initPWA() {
  // Detect Capacitor native Android/iOS app
  const isNativeApp =
    window.Capacitor?.isNativePlatform?.() === true;

  // Service Worker: Web/PWA only
  if (!isNativeApp && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => {
          console.log(
            '[SkillSum AMS] PWA Service Worker Registered',
            reg.scope
          );
        })
        .catch(err => {
          console.warn(
            '[SkillSum AMS] Service Worker registration failed:',
            err
          );
        });
    });
  }

  // Install prompt: Web/PWA only
  if (!isNativeApp) {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;

      const installBtn = document.getElementById('pwa-install-pill');

      if (installBtn) {
        installBtn.style.display = 'inline-flex';

        installBtn.addEventListener('click', () => {
          installBtn.style.display = 'none';

          deferredPrompt.prompt();

          deferredPrompt.userChoice.then(() => {
            deferredPrompt = null;
          });
        });
      }
    });
  }
}

  function resetOnboardingTour() {
    if (typeof SkillSumOnboarding !== 'undefined') {
      SkillSumOnboarding.resetTourProgress(state.currentUser);
    }
  }

  function startProductTour() {
    if (typeof SkillSumOnboarding !== 'undefined') {
      SkillSumOnboarding.restartTour(state.userRole);
    }
  }

  // Public Interface
  return {
    init,
    switchView,
    toggleTheme,
    openModal,
    closeModal,
    showToast,
    loginWithEmail,
    signupWithEmail,
        signOut,
    markAttendance,
    markBulkAttendance,
    clearAttendanceSelection,
    saveAttendance,
    promptResetPassword,
    toggleLockAttendance,
    openAddStudentModal,
    openEditStudentModal,
    saveStudentForm,
    deleteStudent,
    openStudentProfile,
    handleBulkImport,
    handleBulkImportFile,
    downloadExcelTemplate,
    exportStudents,
    openImportModal,
    resetImportModal,
    confirmBulkImport,
    onReportTypeChanged,
    getReportFilters,
    generateAndDisplayReport,
    exportReport,
    addLeaveApplication,
    updateLeaveStatus,
    addHoliday,
    deleteHoliday,
    saveSettings,
    renderUserApprovals,
    approveUser,
    rejectUser,
    refreshApprovalStatus,
    backupDatabase,
    restoreDatabase,
    renderProfileView,
    openEditProfileModal,
    handleAvatarFileSelect,
    removeAvatar,
    saveProfile,
    openChangePasswordModal,
    submitChangePassword,
    openUpdateEmailModal,
    submitUpdateEmail,
    resetOnboardingTour,
    startProductTour,
    handleOrgTypeChange,
    switchOrgType: handleOrgTypeChange,
    saveInitialOrgSetup,
    renderBranchBreakdownSummary,
    promptAddBranch,
    deleteBranch,
    promptAddGroup,
    deleteGroup,
    renderHierarchyManager,
    getUserRole: () => state.userRole,
    getCurrentUser: () => state.currentUser,
    toggleNotificationDrawer,
    filterDashboardCharts: renderDashboardCharts
  };
})();

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', SkillSumApp.init);
