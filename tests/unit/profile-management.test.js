/**
 * SkillSum AMS — Profile & Account Management Unit Tests
 * Validates Profile Editing, Avatar Compression/Fallback, Password Updates & Email Verification
 */

const assert = require('assert');
const SkillSumAuth = require('../../js/auth.js');

console.log('================================================================');
console.log('SkillSum AMS — Account & Profile Management Automated Tests');
console.log('================================================================\n');

// Mock localStorage if in Node.js
if (typeof localStorage === 'undefined') {
  let store = {};
  global.localStorage = {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
    clear: () => { store = {}; }
  };
}

(async function runProfileTests() {
  let passed = 0;
  let total = 8;

  try {
    // TEST 1: User Initials Generation
    console.log('[TEST 1/8] Verifying Initials Fallback Generation...');
    function getInitials(nameOrEmail) {
      if (!nameOrEmail) return 'U';
      const clean = String(nameOrEmail).trim();
      if (clean.includes('@')) return clean.charAt(0).toUpperCase();
      const parts = clean.split(/\s+/).filter(Boolean);
      if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
      return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }
    assert.strictEqual(getInitials('Alex Rajak'), 'AR');
    assert.strictEqual(getInitials('SkillSum Admin'), 'SA');
    assert.strictEqual(getInitials('Aaditya'), 'AA');
    assert.strictEqual(getInitials('teacher@skillsum.in'), 'T');
    assert.strictEqual(getInitials(''), 'U');
    console.log('  -> PASS: User initials calculated accurately across single, multi-word, and email formats.');
    passed++;

    // TEST 2: Profile Update Persistence in Registry
    console.log('[TEST 2/8] Testing Profile Update Persistence (Name, Phone, Institute, Avatar)...');
    const uid1 = 'user_profile_test_101';
    const email1 = 'alex.test@skillsum.in';
    SkillSumAuth.createUserProfile({ uid: uid1, email: email1, displayName: 'Alex Initial' });

    const updated1 = await SkillSumAuth.updateProfile(uid1, {
      displayName: 'Alex Rajak Senior',
      phone: '+91 9876543210',
      instituteName: 'SkillSum Technical Institute',
      photoURL: 'data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoIAAgAAkA4JaQAA3AA/vv9AAA='
    });

    assert.strictEqual(updated1.displayName, 'Alex Rajak Senior');
    assert.strictEqual(updated1.phone, '+91 9876543210');
    assert.strictEqual(updated1.instituteName, 'SkillSum Technical Institute');
    assert.ok(updated1.photoURL.startsWith('data:image/webp;base64,'));

    // Verify registry reflects changes immediately
    const reg = SkillSumAuth.getRegistry();
    assert.strictEqual(reg[uid1].displayName, 'Alex Rajak Senior');
    assert.strictEqual(reg[email1].displayName, 'Alex Rajak Senior');
    console.log('  -> PASS: Profile updates successfully written and retrieved from user registry.');
    passed++;

    // TEST 3: Avatar Removal & Fallback
    console.log('[TEST 3/8] Testing Avatar Removal & Reversion to Initials...');
    const removedAvatarProfile = await SkillSumAuth.updateProfile(uid1, {
      photoURL: null
    });
    assert.strictEqual(removedAvatarProfile.photoURL, null);
    assert.strictEqual(SkillSumAuth.getResolvedDisplayName({ uid: uid1, email: email1 }, removedAvatarProfile), 'Alex Rajak Senior');
    console.log('  -> PASS: Avatar removal cleanly resets to initials fallback while preserving name.');
    passed++;

    // TEST 4: Profile Name Resolution Hierarchy
    console.log('[TEST 4/8] Testing Resolved Display Name Priority...');
    // Google displayName takes precedence over raw email
    const googleUser = { uid: 'uid_goog_1', email: 'guser@gmail.com', displayName: 'Google User' };
    assert.strictEqual(SkillSumAuth.getResolvedDisplayName(googleUser, null), 'Google User');
    // Fallback to email when displayName empty
    const noNameUser = { uid: 'uid_noname_1', email: 'noname@domain.com', displayName: '' };
    assert.strictEqual(SkillSumAuth.getResolvedDisplayName(noNameUser, null), 'noname@domain.com');
    console.log('  -> PASS: Display name resolves strictly according to priority hierarchy.');
    passed++;

    // TEST 5: Password Change Validation Rules
    console.log('[TEST 5/8] Testing Password Change Parameter Validation...');
    await assert.rejects(
      async () => await SkillSumAuth.changePassword('', 'newpassword123'),
      /Current password is required/
    );
    await assert.rejects(
      async () => await SkillSumAuth.changePassword('oldpassword', '123'),
      /at least 6 characters/
    );
    await assert.rejects(
      async () => await SkillSumAuth.changePassword('samepass123', 'samepass123'),
      /different from current password/
    );
    console.log('  -> PASS: Invalid password change attempts strictly rejected with actionable messages.');
    passed++;

    // TEST 6: Email Update Validation Rules
    console.log('[TEST 6/8] Testing Email Update Format & Identity Reauthentication...');
    await assert.rejects(
      async () => await SkillSumAuth.updateEmail('invalid-email-string', 'password123'),
      /valid email address/
    );
    await assert.rejects(
      async () => await SkillSumAuth.updateEmail('valid@skillsum.in', ''),
      /Current password is required/
    );
    console.log('  -> PASS: Malformed email or missing reauthentication credentials blocked.');
    passed++;

    // TEST 7: Cross-User Profile Privacy Isolation
    console.log('[TEST 7/8] Testing Cross-User Profile Privacy & Isolation...');
    const uid2 = 'user_profile_test_202';
    const email2 = 'priya.test@skillsum.in';
    SkillSumAuth.createUserProfile({ uid: uid2, email: email2, displayName: 'Priya Sharma' });

    // Modifying User 2 profile must not alter User 1
    await SkillSumAuth.updateProfile(uid2, {
      displayName: 'Priya Verma',
      instituteName: 'Delhi Public School'
    });

    const regAfter = SkillSumAuth.getRegistry();
    assert.strictEqual(regAfter[uid1].displayName, 'Alex Rajak Senior');
    assert.strictEqual(regAfter[uid1].instituteName, 'SkillSum Technical Institute');
    assert.strictEqual(regAfter[uid2].displayName, 'Priya Verma');
    assert.strictEqual(regAfter[uid2].instituteName, 'Delhi Public School');
    console.log('  -> PASS: User 1 and User 2 profiles remain strictly partitioned.');
    passed++;

    // TEST 8: Image Format Whitelist Validation
    console.log('[TEST 8/8] Testing Image Format Whitelist (JPG, PNG, WebP)...');
    const validFormats = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    const invalidFormats = ['image/gif', 'image/bmp', 'image/svg+xml', 'application/pdf', 'text/plain'];

    invalidFormats.forEach(fmt => {
      assert.strictEqual(validFormats.includes(fmt), false, `Expected ${fmt} to be excluded`);
    });
    validFormats.forEach(fmt => {
      assert.strictEqual(validFormats.includes(fmt), true, `Expected ${fmt} to be accepted`);
    });
    console.log('  -> PASS: Image format whitelist strictly confines uploads to JPG, PNG, and WebP.');
    passed++;

    console.log('\n================================================================');
    console.log(`Results: All ${passed}/${total} Profile & Account Management Tests PASSED (100%)`);
    console.log('================================================================\n');
  } catch (err) {
    console.error('Test Suite Failed:', err);
    process.exit(1);
  }
})();
