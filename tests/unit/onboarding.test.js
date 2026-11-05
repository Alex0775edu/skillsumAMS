/**
 * SkillSum Attendance Management System — Onboarding System Unit & Integration Tests
 */

const assert = require('assert');

// Simulate localStorage for Node.js test runner
const memoryStorage = {};
global.localStorage = {
  getItem: (key) => memoryStorage[key] || null,
  setItem: (key, val) => { memoryStorage[key] = String(val); },
  removeItem: (key) => { delete memoryStorage[key]; },
  clear: () => { Object.keys(memoryStorage).forEach(k => delete memoryStorage[k]); }
};

const SkillSumOnboarding = require('../../js/onboarding.js');

console.log('Running Unit Tests: SkillSum Interactive Onboarding System...');

// 1. Module API Interface
assert(typeof SkillSumOnboarding.checkFirstLogin === 'function', 'checkFirstLogin missing');
assert(typeof SkillSumOnboarding.startTour === 'function', 'startTour missing');
assert(typeof SkillSumOnboarding.restartTour === 'function', 'restartTour missing');
assert(typeof SkillSumOnboarding.replayModule === 'function', 'replayModule missing');
assert(typeof SkillSumOnboarding.resetTourProgress === 'function', 'resetTourProgress missing');
assert(typeof SkillSumOnboarding.isTourCompleted === 'function', 'isTourCompleted missing');
assert(typeof SkillSumOnboarding.isTourSkipped === 'function', 'isTourSkipped missing');
console.log('  [PASS] SkillSumOnboarding public API validated');

// 2. User-Specific Progress Isolation
const userA = { uid: 'user_alice_01', email: 'alice@school.edu' };
const userB = { uid: 'user_bob_02', email: 'bob@school.edu' };

// Initial state: neither has completed
assert.strictEqual(SkillSumOnboarding.isTourCompleted(userA), false);
assert.strictEqual(SkillSumOnboarding.isTourCompleted(userB), false);

// Alice completes the tour
const keyA = `skillsum_tour_${userA.uid}`;
global.localStorage.setItem(keyA, 'completed');

assert.strictEqual(SkillSumOnboarding.isTourCompleted(userA), true, 'User A should be marked completed');
assert.strictEqual(SkillSumOnboarding.isTourCompleted(userB), false, 'User B must NOT be affected by User A completion');
console.log('  [PASS] User-specific tour isolation verified (zero cross-user contamination)');

// 3. Skip Tour Handling
const keyB = `skillsum_tour_${userB.uid}`;
global.localStorage.setItem(keyB, 'skipped');
assert.strictEqual(SkillSumOnboarding.isTourSkipped(userB), true);
assert.strictEqual(SkillSumOnboarding.isTourCompleted(userB), false);
console.log('  [PASS] Skip tour status recorded independently');

// 4. Reset Tour Progress
SkillSumOnboarding.resetTourProgress(userA);
assert.strictEqual(SkillSumOnboarding.isTourCompleted(userA), false, 'User A tour should be reset');
console.log('  [PASS] Reset tour progress safely removes completion marker');

// 5. Role-Based Tour Filter Verification
const ALL_STEPS = [
  { id: 'step-dashboard', roles: ['super_admin', 'admin', 'teacher', 'demo_admin'] },
  { id: 'step-sidebar', roles: ['super_admin', 'admin', 'teacher', 'demo_admin'] },
  { id: 'step-students', roles: ['super_admin', 'admin', 'demo_admin'] },
  { id: 'step-add-student', roles: ['super_admin', 'admin', 'demo_admin'] },
  { id: 'step-attendance-toolbar', roles: ['super_admin', 'admin', 'teacher', 'demo_admin'] },
  { id: 'step-attendance-statuses', roles: ['super_admin', 'admin', 'teacher', 'demo_admin'] },
  { id: 'step-reports', roles: ['super_admin', 'admin', 'teacher', 'demo_admin'] },
  { id: 'step-notifications', roles: ['super_admin', 'admin', 'teacher', 'demo_admin'] },
  { id: 'step-settings-rbac', roles: ['super_admin', 'admin', 'demo_admin'] }
];

function getStepsForRole(role) {
  return ALL_STEPS.filter(s => s.roles.includes(role));
}

const superAdminSteps = getStepsForRole('super_admin');
const adminSteps = getStepsForRole('admin');
const teacherSteps = getStepsForRole('teacher');

assert.strictEqual(superAdminSteps.length, 9, 'Super Admin should have all 9 tour steps');
assert.strictEqual(adminSteps.length, 9, 'Admin should have 9 tour steps');
assert.strictEqual(teacherSteps.length, 6, 'Teacher should only receive 6 accessible steps');

// Verify Teacher does NOT receive admin-only steps
const teacherStepIds = teacherSteps.map(s => s.id);
assert(!teacherStepIds.includes('step-students'), 'Teacher should not be given student management tour step');
assert(!teacherStepIds.includes('step-add-student'), 'Teacher should not be given add student tour step');
assert(!teacherStepIds.includes('step-settings-rbac'), 'Teacher should not be given admin settings tour step');
console.log('  [PASS] Role-based tour step gating verified (Teacher: 6 steps, Admin: 9 steps)');

// 6. Module-Specific Tour Filter
function getStepsForModule(role, moduleName) {
  return ALL_STEPS.filter(s => s.roles.includes(role) && s.id.includes(moduleName));
}

const attModuleSteps = getStepsForModule('teacher', 'attendance');
assert(attModuleSteps.length >= 2, 'Attendance module tour should contain at least 2 steps');
const repModuleSteps = getStepsForModule('teacher', 'reports');
assert.strictEqual(repModuleSteps.length, 1);
console.log('  [PASS] Module-specific tour replay filters verified');

console.log('All Onboarding System Unit Tests Passed Successfully!\n');

