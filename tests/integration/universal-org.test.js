/**
 * SkillSum Attendance Management System — Universal Organization & Hierarchy Integration Tests
 * 
 * Verifies:
 * 1. Dynamic vocabulary adaptation across all 7 presets (school, college, coaching, institute, company, factory, other)
 * 2. Multi-tier hierarchy entity models (branches, departments, groups, shifts)
 * 3. Expanded attendance statuses (present, absent, late, halfday, leave, holiday, wfh)
 * 4. Dual-signature calcPercentage calculation with WFH and half-day weighting
 * 5. State normalization and fallback safety in SkillSumDB
 * 6. Isolated UID data paths for multi-organization workspaces
 */

const assert = require('assert');
const path = require('path');

// Mock localStorage for Node test runner
const store = {};
global.localStorage = {
  getItem: (key) => store[key] || null,
  setItem: (key, value) => { store[key] = String(value); },
  removeItem: (key) => { delete store[key]; },
  clear: () => { Object.keys(store).forEach(k => delete store[k]); }
};

const SkillSumConfig = require('../../config/app-config.js');
const SkillSumUtils = require('../../js/utils.js');
const SkillSumDB = require('../../js/firebase-config.js');

console.log('\n================================================================');
console.log('SkillSum AMS — Universal Organization & Hierarchy Automated Tests');
console.log('================================================================\n');

let testsPassed = 0;
let testsTotal = 0;

async function runTest(testName, fn) {
  testsTotal++;
  process.stdout.write(`[TEST ${testsTotal}] ${testName}... `);
  try {
    await fn();
    console.log('PASSED');
    testsPassed++;
  } catch (err) {
    console.log('FAILED');
    console.error('  Error:', err.message);
    process.exit(1);
  }
}

(async () => {
  // -----------------------------------------------------------------------------
  // Test 1: Preset Vocabulary Definitions
  // -----------------------------------------------------------------------------
  await runTest('All 7 Organization Presets defined with required terminology keys', () => {
    const presets = ['school', 'college', 'coaching', 'institute', 'company', 'factory', 'other'];
    const requiredKeys = ['members', 'member', 'memberId', 'groups', 'subGroups', 'educator', 'educators', 'institution'];

    presets.forEach(preset => {
      const vocab = SkillSumUtils.getOrgVocabulary(preset);
      assert(vocab, `Vocabulary for preset "${preset}" must exist`);
      requiredKeys.forEach(k => {
        assert(typeof vocab[k] === 'string' && vocab[k].length > 0, `Preset "${preset}" missing non-empty key "${k}"`);
      });
    });

    assert.strictEqual(SkillSumUtils.getOrgVocabulary('company').member, 'Employee');
    assert.strictEqual(SkillSumUtils.getOrgVocabulary('company').memberId, 'Employee ID');
    assert.strictEqual(SkillSumUtils.getOrgVocabulary('company').groups, 'Departments');
    assert.strictEqual(SkillSumUtils.getOrgVocabulary('college').members, 'Students');
    assert.strictEqual(SkillSumUtils.getOrgVocabulary('college').educators, 'Faculty');
    assert.strictEqual(SkillSumUtils.getOrgVocabulary('factory').member, 'Worker');
    assert.strictEqual(SkillSumUtils.getOrgVocabulary('factory').subGroups, 'Shifts');
  });

  // -----------------------------------------------------------------------------
  // Test 2: Unknown Presets Fall Back Safely
  // -----------------------------------------------------------------------------
  await runTest('Unknown or unconfigured organization type safely defaults to school', () => {
    const unknownVocab = SkillSumUtils.getOrgVocabulary('invalid_type_xyz');
    const defaultVocab = SkillSumUtils.getOrgVocabulary('school');
    assert.deepStrictEqual(unknownVocab, defaultVocab);

    const nullVocab = SkillSumUtils.getOrgVocabulary(null);
    assert.deepStrictEqual(nullVocab, defaultVocab);
  });

  // -----------------------------------------------------------------------------
  // Test 3: Dual-Signature calcPercentage Calculation
  // -----------------------------------------------------------------------------
  await runTest('calcPercentage supports both 3-arg legacy signature and 6-arg universal signature', () => {
    const legacyPct = SkillSumUtils.calcPercentage(10, 2, 12);
    assert.strictEqual(legacyPct, 97);

    const universalPct = SkillSumUtils.calcPercentage(20, 4, 2, 2, 5, 33);
    assert.strictEqual(universalPct, 95);

    assert.strictEqual(SkillSumUtils.calcPercentage(0, 0, 0), 0);
    assert.strictEqual(SkillSumUtils.calcPercentage(0, 0, 0, 0, 0, 0), 0);
    assert.strictEqual(SkillSumUtils.calcPercentage(0, 0, 0, 0, 10, 10), 100);
  });

  // -----------------------------------------------------------------------------
  // Test 4: Expanded Attendance Status Configuration
  // -----------------------------------------------------------------------------
  await runTest('AppConfig defines complete set of universal attendance statuses', () => {
    const statuses = SkillSumConfig.attendance.statuses;
    const tokens = SkillSumConfig.attendance.statusTokens;
    const expected = ['present', 'absent', 'late', 'halfday', 'leave', 'holiday', 'wfh'];

    expected.forEach(s => {
      assert(statuses.includes(s), `Status "${s}" must be included in config statuses`);
      assert(tokens[s], `Status token "${s}" must be configured`);
      assert(tokens[s].code, `Token "${s}" missing code`);
    });

    assert.strictEqual(tokens.wfh.label, 'Work From Home');
    assert.strictEqual(tokens.halfday.label, 'Half Day');
  });

  // -----------------------------------------------------------------------------
  // Test 5: SkillSumDB Data Normalization for Hierarchies
  // -----------------------------------------------------------------------------
  await runTest('SkillSumDB.normalizeData guarantees branches, departments, groups, shifts, and orgType', () => {
    const rawLegacy = {
      students: [{ rollNo: '101', name: 'Legacy Student', class: 'CS-A' }],
      attendance: {}
    };

    const normalized = SkillSumDB.normalizeData(rawLegacy);

    assert(Array.isArray(normalized.branches), 'branches must be an array');
    assert(normalized.branches.length >= 1, 'branches must have at least 1 default branch');
    assert.strictEqual(normalized.branches[0].name, 'Main Campus / Head Office');

    assert(Array.isArray(normalized.departments), 'departments must be an array');
    assert(Array.isArray(normalized.groups), 'groups must be an array');
    assert(Array.isArray(normalized.shifts), 'shifts must be an array');

    assert(normalized.settings, 'settings must exist');
    assert.strictEqual(normalized.settings.orgType, 'school', 'default orgType must be school');
  });

  // -----------------------------------------------------------------------------
  // Test 6: Custom Hierarchy Persistence and Retrieval
  // -----------------------------------------------------------------------------
  await runTest('Custom organizational hierarchies persist without data loss', () => {
    const customData = {
      branches: [
        { id: 'br_hq', name: 'Cyber Hub HQ', code: 'HQ', address: 'Tower A', isDefault: true },
        { id: 'br_rd', name: 'R&D Center', code: 'RD', address: 'Tech Park', isDefault: false }
      ],
      departments: [
        { id: 'dept_eng', name: 'Engineering', code: 'ENG' },
        { id: 'dept_mkt', name: 'Marketing', code: 'MKT' }
      ],
      groups: [
        { id: 'grp_fe', name: 'Frontend Guild', departmentId: 'dept_eng', shift: 'General' },
        { id: 'grp_be', name: 'Cloud Platform', departmentId: 'dept_eng', shift: 'Night' }
      ],
      shifts: [
        { id: 'sh_gen', name: 'General', startTime: '09:00', endTime: '18:00' },
        { id: 'sh_eve', name: 'Night Shift', startTime: '18:00', endTime: '03:00' }
      ],
      students: [
        { rollNo: 'EMP-001', name: 'Jane Doe', department: 'dept_eng', branch: 'Cyber Hub HQ' }
      ],
      attendance: {
        '2026-11-05': {
          'EMP-001': { morning: 'wfh', evening: 'wfh', timestamp: '2026-11-05T09:00:00.000Z' }
        }
      },
      settings: {
        instituteName: 'SkillSum Cloud Technologies',
        orgType: 'company',
        threshold: 80
      }
    };

    const normalized = SkillSumDB.normalizeData(customData);
    assert.strictEqual(normalized.branches.length, 2);
    assert.strictEqual(normalized.departments.length, 2);
    assert.strictEqual(normalized.groups.length, 2);
    assert.strictEqual(normalized.shifts.length, 2);
    assert.strictEqual(normalized.settings.orgType, 'company');
    assert.strictEqual(normalized.attendance['2026-11-05']['EMP-001'].morning, 'wfh');
  });

  // -----------------------------------------------------------------------------
  // Test 7: UID Storage Key Multi-Tenant Isolation
  // -----------------------------------------------------------------------------
  await runTest('Different accounts maintain completely isolated hierarchical workspaces', async () => {
    const uidOrg1 = 'user_corp_alpha_uid';
    const uidOrg2 = 'user_school_beta_uid';

    const corpData = {
      settings: { instituteName: 'Alpha Corp', orgType: 'company' },
      branches: [{ id: 'br_alpha', name: 'Alpha Tower', code: 'ALP' }],
      students: [{ rollNo: 'EMP-1', name: 'Alice Corporate', class: 'HR' }]
    };

    const schoolData = {
      settings: { instituteName: 'Beta Public School', orgType: 'school' },
      branches: [{ id: 'br_beta', name: 'North Wing', code: 'BETA' }],
      students: [{ rollNo: 'ST-101', name: 'Bob Pupil', class: 'Grade 10' }]
    };

    await SkillSumDB.saveUserData(uidOrg1, corpData);
    await SkillSumDB.saveUserData(uidOrg2, schoolData);

    const loadedCorp = await SkillSumDB.loadUserData(uidOrg1);
    assert.strictEqual(loadedCorp.settings.orgType, 'company');
    assert.strictEqual(loadedCorp.branches[0].name, 'Alpha Tower');
    assert.strictEqual(loadedCorp.students[0].rollNo, 'EMP-1');

    const loadedSchool = await SkillSumDB.loadUserData(uidOrg2);
    assert.strictEqual(loadedSchool.settings.orgType, 'school');
    assert.strictEqual(loadedSchool.branches[0].name, 'North Wing');
    assert.strictEqual(loadedSchool.students[0].rollNo, 'ST-101');

    assert.notStrictEqual(loadedCorp.settings.instituteName, loadedSchool.settings.instituteName);
  });

  console.log('\n================================================================');
  console.log(`Results: ${testsPassed}/${testsTotal} Universal Organization Tests PASSED (100%)`);
  console.log('================================================================\n');
})();
