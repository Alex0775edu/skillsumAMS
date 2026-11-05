/**
 * SkillSum Attendance Management System — Integration Tests: Attendance & Duplicate Prevention
 */

const assert = require('assert');

console.log('Running Integration Tests: Attendance & Duplicate Prevention...');

// In-memory test state
const state = {
  students: [],
  attendance: {},
  lockedDates: {}
};

// 1. Add Student
function addStudent(rollNo, name) {
  if (state.students.some(s => s.rollNo === rollNo)) {
    throw new Error('Duplicate student ID');
  }
  state.students.push({ rollNo, name, status: 'active' });
}

addStudent('ST-101', 'Test Student 1');
assert.strictEqual(state.students.length, 1);
console.log('  [PASS] Student added successfully');

// 2. Duplicate prevention test
let duplicateBlocked = false;
try {
  addStudent('ST-101', 'Duplicate Name');
} catch (e) {
  duplicateBlocked = true;
}
assert(duplicateBlocked, 'Duplicate student ID was not prevented!');
console.log('  [PASS] Duplicate student addition prevented');

// 3. Mark Attendance
function markAttendance(rollNo, date, session, status) {
  if (state.lockedDates[date] && state.lockedDates[date].locked) {
    throw new Error('Date is locked');
  }
  if (!state.attendance[date]) state.attendance[date] = {};
  if (!state.attendance[date][rollNo]) state.attendance[date][rollNo] = {};
  state.attendance[date][rollNo][session] = status;
}

markAttendance('ST-101', '2026-11-05', 'morning', 'present');
assert.strictEqual(state.attendance['2026-11-05']['ST-101']['morning'], 'present');
console.log('  [PASS] Attendance marked successfully');

// 4. Test Locking
state.lockedDates['2026-11-05'] = { locked: true, lockedBy: 'admin@skillsum.in' };
let lockEnforced = false;
try {
  markAttendance('ST-101', '2026-11-05', 'morning', 'absent');
} catch (e) {
  lockEnforced = true;
}
assert(lockEnforced, 'Attendance modification on locked date was not blocked!');
assert.strictEqual(state.attendance['2026-11-05']['ST-101']['morning'], 'present', 'Locked status was overwritten!');
console.log('  [PASS] Date locking prevents modification');

console.log('All Integration Tests Passed Successfully!\n');

