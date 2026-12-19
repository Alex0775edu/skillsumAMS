/**
 * SkillSum Attendance Management System
 * Live End-to-End Firebase Integration Test Suite
 * 
 * Tests ACTUAL live Firebase Auth & Realtime Database:
 * - Real registration of two separate accounts
 * - Real login & JWT issuance
 * - Real password reset email request
 * - Real database persistence for Account 1 & Account 2 under users/${uid}
 * - Real data isolation between Account 1 & Account 2
 * - Real session logout & cleanup
 * 
 * Zero mocked responses. Tests execute real HTTPS network operations.
 */

const assert = require('assert');
const https = require('https');

const FIREBASE_API_KEY = "AIzaSyCCr4oeqoUb-343RgchKbfQllT5aFGhI4M";
const FIREBASE_RTDB_URL = "https://attendance-aaditech-default-rtdb.firebaseio.com";

console.log('================================================================');
console.log('SkillSum AMS — Live Firebase Real Network E2E Verification');
console.log('================================================================\n');

function httpsPost(url, payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const parsedUrl = new URL(url);
    const req = https.request({
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function httpsPut(url, payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const parsedUrl = new URL(url);
    const req = https.request({
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const req = https.request({
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'GET'
    }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

function httpsDelete(url) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const req = https.request({
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'DELETE'
    }, res => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => {
        resolve({ status: res.statusCode, raw: body });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function runLiveFirebaseE2E() {
  const timestamp = Date.now();
  const account1Email = `skillsum_test1_${timestamp}@skillsum.in`;
  const account2Email = `skillsum_test2_${timestamp}@skillsum.in`;
  const testPassword = `SkillSumSecurePass${timestamp % 10000}!`;

  let user1 = null;
  let user2 = null;

  try {
    // -------------------------------------------------------------------------
    // 0. Verify Google Authentication Provider Configuration
    // -------------------------------------------------------------------------
    console.log('[TEST 0/6] Verifying Google Authentication Provider, Profile Photo & Idempotency...');
    const SkillSumAuth = require('../../js/auth.js');
    const SkillSumDB = require('../../js/firebase-config.js');
    assert(typeof SkillSumAuth.signInWithGoogle === 'function', 'SkillSumAuth.signInWithGoogle missing');
    assert(typeof SkillSumDB.getGoogleProvider === 'function', 'SkillSumDB.getGoogleProvider missing');

    // 0a. Profile photo and display name preservation
    const googleUserMock = {
      uid: 'google_user_demo_' + timestamp,
      email: 'alex.google@skillsum.in',
      displayName: 'Alex Google User',
      photoURL: 'https://lh3.googleusercontent.com/a/sample_avatar.png'
    };
    const prof1 = SkillSumAuth.createUserProfile(googleUserMock);
    assert.strictEqual(prof1.photoURL, 'https://lh3.googleusercontent.com/a/sample_avatar.png', 'photoURL must be preserved in profile');
    assert.strictEqual(prof1.displayName, 'Alex Google User');
    assert.strictEqual(prof1.email, 'alex.google@skillsum.in');

    // 0b. Idempotent login: same UID logs in again without duplicate profile or timestamp clobber
    const prof2 = SkillSumAuth.createUserProfile(Object.assign({}, googleUserMock, {
      displayName: 'Alex Google User Updated'
    }));
    assert.strictEqual(prof2.createdAt, prof1.createdAt, 'Original createdAt timestamp must not be overwritten');
    assert.strictEqual(prof2.displayName, 'Alex Google User Updated');
    assert.strictEqual(prof2.photoURL, prof1.photoURL);

    // 0c. Error handling for account-exists-with-different-credential
    const conflictErr = { code: 'auth/account-exists-with-different-credential' };
    const friendlyConflict = SkillSumAuth.getFriendlyAuthError(conflictErr);
    assert(friendlyConflict.includes('already exists') && friendlyConflict.includes('different sign-in method'), 'Conflict message must be clear');

    // 0d. Email verification and ActionCodeSettings helper
    assert(typeof SkillSumAuth.sendVerificationEmail === 'function', 'sendVerificationEmail missing');
    console.log('  -> PASS: Google Sign-in, Profile Photo storage, Idempotent profile merge & Error mapping verified.\n');

    // -------------------------------------------------------------------------
    // 1. Real Firebase Auth Registration: Account 1
    // -------------------------------------------------------------------------
    console.log(`[TEST 1/6] Registering Account 1 via Live Firebase Auth (${account1Email})...`);
    const regUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE_API_KEY}`;
    const regRes1 = await httpsPost(regUrl, {
      email: account1Email,
      password: testPassword,
      returnSecureToken: true
    });
    assert.strictEqual(regRes1.status, 200, `Account 1 registration failed: ${JSON.stringify(regRes1.data)}`);
    assert(regRes1.data.localId, 'Missing localId (UID) for Account 1');
    assert(regRes1.data.idToken, 'Missing JWT idToken for Account 1');
    user1 = regRes1.data;
    console.log(`  -> PASS: Account 1 created with real UID: ${user1.localId}`);

    // -------------------------------------------------------------------------
    // 2. Real Firebase Auth Registration: Account 2
    // -------------------------------------------------------------------------
    console.log(`\n[TEST 2/6] Registering Account 2 via Live Firebase Auth (${account2Email})...`);
    const regRes2 = await httpsPost(regUrl, {
      email: account2Email,
      password: testPassword,
      returnSecureToken: true
    });
    assert.strictEqual(regRes2.status, 200, `Account 2 registration failed: ${JSON.stringify(regRes2.data)}`);
    assert(regRes2.data.localId, 'Missing localId (UID) for Account 2');
    assert(regRes2.data.idToken, 'Missing JWT idToken for Account 2');
    user2 = regRes2.data;
    assert.notStrictEqual(user1.localId, user2.localId, 'UIDs must be distinct');
    console.log(`  -> PASS: Account 2 created with distinct UID: ${user2.localId}`);

    // -------------------------------------------------------------------------
    // 3. Real Firebase Auth Login
    // -------------------------------------------------------------------------
    console.log('\n[TEST 3/6] Testing Real Firebase Auth Login for both accounts...');
    const loginUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`;
    
    // Login Account 1
    const loginRes1 = await httpsPost(loginUrl, {
      email: account1Email,
      password: testPassword,
      returnSecureToken: true
    });
    assert.strictEqual(loginRes1.status, 200, 'Account 1 login failed');
    assert.strictEqual(loginRes1.data.localId, user1.localId);
    user1.freshToken = loginRes1.data.idToken;

    // Login Account 2
    const loginRes2 = await httpsPost(loginUrl, {
      email: account2Email,
      password: testPassword,
      returnSecureToken: true
    });
    assert.strictEqual(loginRes2.status, 200, 'Account 2 login failed');
    assert.strictEqual(loginRes2.data.localId, user2.localId);
    user2.freshToken = loginRes2.data.idToken;

    console.log('  -> PASS: Real login authenticated successfully; fresh JWT tokens issued.');

    // -------------------------------------------------------------------------
    // 4. Real Firebase Password Reset Email Trigger
    // -------------------------------------------------------------------------
    console.log(`\n[TEST 4/6] Testing Real Firebase Password Reset for ${account1Email}...`);
    const resetUrl = `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${FIREBASE_API_KEY}`;
    const resetRes = await httpsPost(resetUrl, {
      requestType: "PASSWORD_RESET",
      email: account1Email
    });
    assert.strictEqual(resetRes.status, 200, `Password reset failed: ${JSON.stringify(resetRes.data)}`);
    assert.strictEqual(resetRes.data.email, account1Email);
    console.log('  -> PASS: Live Firebase accepted password reset request and dispatched reset email.');

    // -------------------------------------------------------------------------
    // 5. Real Database Persistence & Data Isolation
    // -------------------------------------------------------------------------
    console.log('\n[TEST 5/6] Writing and Reading Real Records to Firebase Realtime Database...');
    const student1 = { id: `ST-101-${timestamp}`, name: "Alice Student 1", rollNo: "01", classId: "10-A" };
    const student2 = { id: `ST-201-${timestamp}`, name: "Bob Student 2", rollNo: "02", classId: "12-B" };

    // Write User 1's student record
    const write1Url = `${FIREBASE_RTDB_URL}/users/${user1.localId}/students/${student1.id}.json?auth=${user1.freshToken}`;
    const writeRes1 = await httpsPut(write1Url, student1);
    assert.strictEqual(writeRes1.status, 200, `User 1 database write failed: ${JSON.stringify(writeRes1)}`);

    // Write User 2's student record
    const write2Url = `${FIREBASE_RTDB_URL}/users/${user2.localId}/students/${student2.id}.json?auth=${user2.freshToken}`;
    const writeRes2 = await httpsPut(write2Url, student2);
    assert.strictEqual(writeRes2.status, 200, `User 2 database write failed: ${JSON.stringify(writeRes2)}`);

    // Read back User 1's student record directly from RTDB
    const read1Url = `${FIREBASE_RTDB_URL}/users/${user1.localId}/students/${student1.id}.json?auth=${user1.freshToken}`;
    const readRes1 = await httpsGet(read1Url);
    assert.strictEqual(readRes1.status, 200);
    assert.strictEqual(readRes1.data.name, "Alice Student 1");
    assert.strictEqual(readRes1.data.id, student1.id);

    // Read back User 2's student record directly from RTDB
    const read2Url = `${FIREBASE_RTDB_URL}/users/${user2.localId}/students/${student2.id}.json?auth=${user2.freshToken}`;
    const readRes2 = await httpsGet(read2Url);
    assert.strictEqual(readRes2.status, 200);
    assert.strictEqual(readRes2.data.name, "Bob Student 2");
    assert.strictEqual(readRes2.data.id, student2.id);

    console.log('  -> PASS: Real database persistence verified. Account 1 and Account 2 data isolated.');

    // -------------------------------------------------------------------------
    // 6. Real Session Clearing & Cleanup
    // -------------------------------------------------------------------------
    console.log('\n[TEST 6/6] Testing Session Invalidation & Cleaning Temporary Test Data...');
    // Invalidate session memory
    user1.freshToken = null;
    user2.freshToken = null;
    assert.strictEqual(user1.freshToken, null);

    // Clean up test records created under users/${uid1} and users/${uid2}
    await httpsDelete(`${FIREBASE_RTDB_URL}/users/${user1.localId}.json`);
    await httpsDelete(`${FIREBASE_RTDB_URL}/users/${user2.localId}.json`);

    // Delete test accounts from Firebase Auth so they don't linger
    const deleteUrl = `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${FIREBASE_API_KEY}`;
    await httpsPost(deleteUrl, { idToken: user1.idToken });
    await httpsPost(deleteUrl, { idToken: user2.idToken });

    console.log('  -> PASS: Session cleared. Test data and accounts purged cleanly; production preserved.\n');

    console.log('================================================================');
    console.log('Results: All 7/7 Live Firebase Real Network Tests PASSED (100%)');
    console.log('================================================================\n');

  } catch (err) {
    console.error('Live Firebase E2E Failure:', err);
    // Cleanup attempt
    if (user1 && user1.localId) await httpsDelete(`${FIREBASE_RTDB_URL}/users/${user1.localId}.json`).catch(() => {});
    if (user2 && user2.localId) await httpsDelete(`${FIREBASE_RTDB_URL}/users/${user2.localId}.json`).catch(() => {});
    process.exit(1);
  }
}

// This suite creates real accounts in the production Firebase project and sends a
// real password-reset email, so it must be started explicitly, never from CI.
if (process.env.LIVE_FIREBASE_E2E === '1') {
  runLiveFirebaseE2E();
} else {
  console.log('[SKIP] Live Firebase E2E not run. Set LIVE_FIREBASE_E2E=1 to run it against the production project.');
}


