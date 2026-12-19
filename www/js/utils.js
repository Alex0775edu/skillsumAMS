/**
 * SkillSum Innovations - Attendance Management System
 * Shared Utilities, Security Sanitization & Universal Vocabulary Engine
 * Version: 2.3.0
 */

const SkillSumUtils = (function() {
  /**
   * Escape HTML entities to eliminate stored and DOM-based Cross-Site Scripting (XSS)
   */
  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Format date into YYYY-MM-DD format
   */
  function formatDate(d) {
    const date = new Date(d);
    if (isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Safe CSV cell escaping following RFC 4180
   */
  function escapeCSV(val) {
    let cell = val === undefined || val === null ? '' : String(val);
    if (cell.includes(',') || cell.includes('"') || cell.includes('\n') || cell.includes('\r')) {
      cell = `"${cell.replace(/"/g, '""')}"`;
    }
    return cell;
  }

  /**
   * Safe JSON parser that avoids throwing uncaught syntax errors
   */
  function safeJSONParse(str, fallback = null) {
    try {
      return JSON.parse(str);
    } catch (e) {
      return fallback;
    }
  }

  /**
   * Calculate turnout percentage with custom weighting & dual-signature support
   * Signature 1: calcPercentage(present, late, halfday, leave, totalSessions)
   * Signature 2: calcPercentage(present, late, halfday, leave, wfh, totalSessions)
   */
  function calcPercentage(...args) {
    let present = 0;
    let late = 0;
    let halfday = 0;
    let leave = 0;
    let wfh = 0;
    let totalSessions = 0;

    if (args.length <= 3) {
      // 3-arg signature: calcPercentage(present, late, totalSessions)
      present = args[0] || 0;
      late = args[1] || 0;
      totalSessions = args[2] || 0;
    } else if (args.length === 5) {
      // 5-arg signature: calcPercentage(present, late, halfday, leave, totalSessions)
      present = args[0] || 0;
      late = args[1] || 0;
      halfday = args[2] || 0;
      leave = args[3] || 0;
      totalSessions = args[4] || 0;
    } else {
      // 6-arg signature: calcPercentage(present, late, halfday, leave, wfh, totalSessions)
      present = args[0] || 0;
      late = args[1] || 0;
      halfday = args[2] || 0;
      leave = args[3] || 0;
      wfh = args[4] || 0;
      totalSessions = args[5] || 0;
    }

    if (!totalSessions || totalSessions <= 0) return 0;
    const score = (present * 1.0) + (wfh * 1.0) + (late * 0.8) + (halfday * 0.5) + (leave * 1.0);
    return Math.min(100, Math.round((score / totalSessions) * 100));
  }

  /**
   * Universal Vocabulary Dictionary by Organization Type
   */
  const ORG_VOCABULARIES = {
    school: {
      id: 'school',
      name: 'School / K-12 Academy',
      icon: 'fa-school',
      member: 'Student',
      members: 'Students',
      staff: 'Teacher',
      staffs: 'Teachers',
      group: 'Class',
      groups: 'Classes',
      subGroup: 'Section',
      subGroups: 'Sections',
      branch: 'Branch / Campus',
      branches: 'Branches',
      identifier: 'Roll No',
      session: 'Period / Session',
      hierarchyName: 'Class & Section Hierarchy'
    },
    college: {
      id: 'college',
      name: 'College / University',
      icon: 'fa-university',
      member: 'Student',
      members: 'Students',
      staff: 'Faculty / Professor',
      staffs: 'Faculty',
      group: 'Department',
      groups: 'Departments',
      subGroup: 'Semester / Course',
      subGroups: 'Semesters',
      branch: 'Campus',
      branches: 'Campuses',
      identifier: 'Enrollment / PRN',
      session: 'Lecture / Session',
      hierarchyName: 'Department & Semester Hierarchy'
    },
    coaching: {
      id: 'coaching',
      name: 'Coaching / Tuition Center',
      icon: 'fa-chalkboard-teacher',
      member: 'Student',
      members: 'Students',
      staff: 'Faculty / Tutor',
      staffs: 'Faculty',
      group: 'Batch',
      groups: 'Batches',
      subGroup: 'Subject',
      subGroups: 'Subjects',
      branch: 'Center / Branch',
      branches: 'Centers',
      identifier: 'Student ID',
      session: 'Batch Time / Session',
      hierarchyName: 'Batch & Subject Hierarchy'
    },
    institute: {
      id: 'institute',
      name: 'Computer / Training Institute',
      icon: 'fa-laptop-code',
      member: 'Trainee',
      members: 'Trainees',
      staff: 'Trainer / Instructor',
      staffs: 'Trainers',
      group: 'Course / Batch',
      groups: 'Batches',
      subGroup: 'Module',
      subGroups: 'Modules',
      branch: 'Training Branch',
      branches: 'Branches',
      identifier: 'Trainee ID',
      session: 'Lab / Session',
      hierarchyName: 'Course & Batch Hierarchy'
    },
    company: {
      id: 'company',
      name: 'Company / Corporate Office',
      icon: 'fa-building',
      member: 'Employee',
      members: 'Employees',
      staff: 'Manager / Team Lead',
      staffs: 'Managers',
      group: 'Department',
      groups: 'Departments',
      subGroup: 'Team / Project',
      subGroups: 'Teams',
      branch: 'Office / Branch',
      branches: 'Offices',
      identifier: 'Employee ID',
      session: 'Shift (General / Rotational)',
      hierarchyName: 'Department & Team Hierarchy'
    },
    factory: {
      id: 'factory',
      name: 'Factory / Industrial Plant',
      icon: 'fa-industry',
      member: 'Worker',
      members: 'Workers',
      staff: 'Supervisor / Foreman',
      staffs: 'Supervisors',
      group: 'Department / Unit',
      groups: 'Departments',
      subGroup: 'Shift / Line',
      subGroups: 'Shifts',
      branch: 'Plant / Facility',
      branches: 'Plants',
      identifier: 'Worker ID',
      session: 'Shift (Day / Night)',
      hierarchyName: 'Unit & Line Hierarchy'
    },
    other: {
      id: 'other',
      name: 'General Organization',
      icon: 'fa-users',
      member: 'Member',
      members: 'Members',
      staff: 'Coordinator',
      staffs: 'Coordinators',
      group: 'Group',
      groups: 'Groups',
      subGroup: 'Sub-group',
      subGroups: 'Sub-groups',
      branch: 'Branch / Location',
      branches: 'Branches',
      identifier: 'Member ID',
      session: 'Session',
      hierarchyName: 'Group & Team Hierarchy'
    }
  };

  function getOrgVocabulary(orgType = 'school') {
    const v = ORG_VOCABULARIES[orgType] || ORG_VOCABULARIES.school;
    return {
      ...v,
      memberId: v.identifier,
      educator: v.staff,
      educators: v.staffs,
      institution: v.name
    };
  }

  /**
   * Debounce helper for search inputs
   */
  function debounce(fn, delay = 250) {
    let timeoutId;
    return function(...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /**
   * Universal File Download & Save Handler
   * Works across Android WebView (via NativeFileBridge) and Desktop Browsers (via Blob download)
   * @param {string} base64Data - Raw file data encoded in Base64
   * @param {string} filename - Target file name (e.g. report.xlsx)
   * @param {string} mimeType - Standard MIME type
   * @returns {boolean}
   */
  function downloadOrSaveFile(base64Data, filename, mimeType) {
    if (!base64Data || !filename) return false;

    // 1. Android Native Bridge (Physical Android phone / WebView)
    if (typeof window !== 'undefined' && window.SkillSumNativeBridge && typeof window.SkillSumNativeBridge.saveAndOpenFile === 'function') {
      try {
        console.log('[SkillSumNativeBridge] Saving file natively to Downloads:', filename);
        const ok = window.SkillSumNativeBridge.saveAndOpenFile(base64Data, filename, mimeType || 'application/octet-stream');
        if (ok) return true;
      } catch (e) {
        console.warn('[SkillSumNativeBridge] Native save failed, attempting browser fallback:', e);
      }
    }

    // 2. Browser Blob Fallback (Desktop, PWA, mobile Chrome)
    try {
      if (typeof atob !== 'function' || typeof Blob !== 'function' || typeof URL !== 'function') {
        return false;
      }
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: mimeType || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      return true;
    } catch (err) {
      console.error('[SkillSumUtils.downloadOrSaveFile] Error saving file:', err);
      return false;
    }
  }

  return {
    escapeHTML,
    formatDate,
    escapeCSV,
    safeJSONParse,
    calcPercentage,
    getOrgVocabulary,
    ORG_VOCABULARIES,
    debounce,
    downloadOrSaveFile
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = SkillSumUtils;
}
