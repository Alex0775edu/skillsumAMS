/**
 * SkillSum Innovations - Attendance Management System
 * Centralized Application Configuration & Constants
 * Version: 2.3.0 — Universal Multi-Organization Platform
 */

const SkillSumConfig = Object.freeze({
  brand: {
    name: 'SkillSum Innovations',
    product: 'SkillSum Attendance Management System',
    shortName: 'SkillSum AMS',
    tagline: 'Innovate. Build. Grow.',
    slogan: 'Building Mastery & Success.',
    website: 'https://skillsum.in',
    instagram: 'https://instagram.com/skillsum.inn',
    youtube: 'https://youtube.com/@skillsum-in',
    logo: 'images/logo/skillsum_logo.png',
    favicon: 'images/favicon/favicon.png'
  },

  // 1. Universal Organization Profiles & Dynamic Vocabulary
  orgTypes: {
    school: {
      id: 'school',
      name: 'School / K-12 Academy',
      icon: 'fa-school',
      memberLabel: 'Student',
      membersLabel: 'Students',
      staffLabel: 'Teacher',
      staffsLabel: 'Teachers',
      groupLabel: 'Class',
      groupsLabel: 'Classes',
      subGroupLabel: 'Section',
      subGroupsLabel: 'Sections',
      hierarchy: ['Campus', 'Class', 'Section'],
      identifierLabel: 'Roll Number',
      sessionTypes: ['morning', 'afternoon', 'full-day']
    },
    college: {
      id: 'college',
      name: 'College / University',
      icon: 'fa-university',
      memberLabel: 'Student',
      membersLabel: 'Students',
      staffLabel: 'Faculty / Professor',
      staffsLabel: 'Faculty',
      groupLabel: 'Department',
      groupsLabel: 'Departments',
      subGroupLabel: 'Semester / Course',
      subGroupsLabel: 'Semesters',
      hierarchy: ['Campus', 'Department', 'Course / Semester'],
      identifierLabel: 'Enrollment / PRN',
      sessionTypes: ['lecture', 'lab', 'full-day']
    },
    coaching: {
      id: 'coaching',
      name: 'Coaching / Tuition Center',
      icon: 'fa-chalkboard-teacher',
      memberLabel: 'Student',
      membersLabel: 'Students',
      staffLabel: 'Faculty / Tutor',
      staffsLabel: 'Faculty',
      groupLabel: 'Batch',
      groupsLabel: 'Batches',
      subGroupLabel: 'Subject',
      subGroupsLabel: 'Subjects',
      hierarchy: ['Center', 'Batch', 'Subject'],
      identifierLabel: 'Student ID',
      sessionTypes: ['morning', 'evening', 'weekend']
    },
    institute: {
      id: 'institute',
      name: 'Computer / Training Institute',
      icon: 'fa-laptop-code',
      memberLabel: 'Trainee',
      membersLabel: 'Trainees',
      staffLabel: 'Trainer / Instructor',
      staffsLabel: 'Trainers',
      groupLabel: 'Course / Batch',
      groupsLabel: 'Batches',
      subGroupLabel: 'Module',
      subGroupsLabel: 'Modules',
      hierarchy: ['Branch', 'Course', 'Batch'],
      identifierLabel: 'Trainee ID',
      sessionTypes: ['morning', 'afternoon', 'weekend']
    },
    company: {
      id: 'company',
      name: 'Company / Corporate Office',
      icon: 'fa-building',
      memberLabel: 'Employee',
      membersLabel: 'Employees',
      staffLabel: 'Manager / Lead',
      staffsLabel: 'Managers',
      groupLabel: 'Department',
      groupsLabel: 'Departments',
      subGroupLabel: 'Team / Project',
      subGroupsLabel: 'Teams',
      hierarchy: ['Office', 'Department', 'Team'],
      identifierLabel: 'Employee ID',
      sessionTypes: ['general', 'shift-1', 'shift-2', 'full-day']
    },
    factory: {
      id: 'factory',
      name: 'Factory / Industrial Plant',
      icon: 'fa-industry',
      memberLabel: 'Worker',
      membersLabel: 'Workers',
      staffLabel: 'Supervisor / Foreman',
      staffsLabel: 'Supervisors',
      groupLabel: 'Department / Unit',
      groupsLabel: 'Departments',
      subGroupLabel: 'Shift / Line',
      subGroupsLabel: 'Shifts',
      hierarchy: ['Plant', 'Unit', 'Shift'],
      identifierLabel: 'Worker ID',
      sessionTypes: ['morning-shift', 'night-shift', 'general']
    },
    other: {
      id: 'other',
      name: 'General Organization',
      icon: 'fa-users',
      memberLabel: 'Member',
      membersLabel: 'Members',
      staffLabel: 'Coordinator',
      staffsLabel: 'Coordinators',
      groupLabel: 'Group',
      groupsLabel: 'Groups',
      subGroupLabel: 'Sub-group',
      subGroupsLabel: 'Sub-groups',
      hierarchy: ['Branch', 'Group', 'Sub-group'],
      identifierLabel: 'Member ID',
      sessionTypes: ['morning', 'evening', 'full-day']
    }
  },

  attendance: {
    statuses: ['present', 'absent', 'late', 'halfday', 'leave', 'holiday', 'wfh'],
    sessions: ['morning', 'afternoon', 'evening', 'night', 'full-day', 'general'],
    defaultThresholdPercent: 75,
    statusTokens: {
      present: { code: 'P', label: 'Present', color: '#059669', bg: '#ecfdf5', weight: 1.0 },
      absent: { code: 'A', label: 'Absent', color: '#e11d48', bg: '#ffe4e6', weight: 0.0 },
      late: { code: 'L', label: 'Late', color: '#d97706', bg: '#fef3c7', weight: 0.8 },
      halfday: { code: 'HD', label: 'Half Day', color: '#0284c7', bg: '#e0f2fe', weight: 0.5 },
      leave: { code: 'LV', label: 'Leave', color: '#7c3aed', bg: '#f3e8ff', weight: 0.0 },
      holiday: { code: 'H', label: 'Holiday', color: '#4b5563', bg: '#f3f4f6', weight: 0.0 },
      wfh: { code: 'WFH', label: 'Work From Home', color: '#0d9488', bg: '#ccfbf1', weight: 1.0 }
    }
  },

  // Single-User Architecture: Roles removed
  storageKeys: {
    THEME: 'skillsum_theme',
    LOCAL_STATE: 'skillsum_local_state',
    SYNC_QUEUE: 'skillsum_sync_queue',
    CUSTOM_FIREBASE_CONFIG: 'skillsum_custom_firebase_config'
  },

  version: '2.4.0'
});

if (typeof module !== 'undefined' && module.exports) {
  module.exports = SkillSumConfig;
}
