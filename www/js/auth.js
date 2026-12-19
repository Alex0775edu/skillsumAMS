/**
 * SkillSum Innovations - Attendance Management System
 * Universal Single-User Authentication & Firebase Identity Management Module
 * Version: 2.5.0 â€” Google OAuth & Email/Password Architecture
 *
 * Core Architectural Standards:
 * 1. ZERO user roles: No Super Admin, Admin, Teacher, or Student login roles.
 * 2. Every authenticated account is the sole owner of its private workspace (`users/${auth.uid}`).
 * 3. Dual Authentication Providers: Google Sign-In and Email/Password registration & login.
 * 4. Google popup authentication with automatic redirect fallback.
 * 5. Display name, email, and Google profile photo persisted in user profile.
 * 6. Idempotent profiles: Prevent duplicate profile creation upon subsequent logins.
 * 7. Safe handling of `auth/account-exists-with-different-credential`.
 * 8. Branded password reset and email verification configuration.
 * 9. Explicit session persistence and clean logout redirection.
 */

const SkillSumAuth = (function() {
  'use strict';

  const STORAGE_KEY_REGISTRY = 'skillsum_user_registry';
  let inMemoryRegistry = {};

  /**
   * Safe localStorage helper with SSR / Node.js test environment support
   */
  function getRegistry() {
    if (typeof localStorage !== 'undefined') {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY_REGISTRY) || '{}');
      } catch (e) {
        return {};
      }
    }
    return inMemoryRegistry;
  }

  function saveRegistry(reg) {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEY_REGISTRY, JSON.stringify(reg));
      } catch (e) {
        console.error('[SkillSumAuth] Failed to save user registry:', e);
      }
    } else {
      inMemoryRegistry = reg;
    }
  }

  /**
   * User-Friendly Authentication Error Code Mapping
   */
  function getFriendlyAuthError(err) {
    if (!err) return 'An unknown error occurred.';
    const code = err.code || '';
    switch (code) {
      case 'auth/account-exists-with-different-credential':
        return 'An account already exists with this email address using a different sign-in method. Please sign in using your original method.';
      case 'auth/wrong-password':
      case 'auth/user-not-found':
      case 'auth/invalid-credential':
        return 'Invalid email or password. Please verify your credentials and try again.';
      case 'auth/email-already-in-use':
        return 'Email already in use. Please sign in instead.';
      case 'auth/weak-password':
        return 'Password is too weak. Please choose a password with at least 6 characters.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/user-disabled':
        return 'This account has been disabled. Please contact SkillSum support.';
      case 'auth/popup-blocked':
        return 'Sign-in popup was blocked by your browser. Please enable popups or use redirect authentication.';
      case 'auth/popup-closed-by-user':
        return 'The sign-in popup was closed before completing authentication. Please try again.';
      case 'auth/cancelled-popup-request':
        return 'Authentication request cancelled due to a newer request.';
      case 'auth/network-request-failed':
        return 'Network connection failed. Please check your internet connectivity.';
      case 'auth/too-many-requests':
        return 'Too many requests. Please wait a few moments before trying again.';
      case 'auth/requires-recent-login':
        return 'This security operation requires recent authentication. Please sign in again.';
      default:
        return err.message || 'Authentication error. Please try again.';
    }
  }

  /**
   * Single-User Architecture: Every account has full access within its private workspace.
   */
  function determineUserRole(userOrEmail) {
    if (!userOrEmail) return null;
    return 'user';
  }

  /**
   * Account status: Every registered account is immediately active and approved.
   */
  function determineUserStatus(userOrEmail) {
    if (!userOrEmail) return null;
    return 'approved';
  }

  /**
   * Initialize or update a private workspace profile for the authenticated account
   * Avoids duplicate profile generation on subsequent logins by merging data safely.
   */
  function createUserProfile(user, explicitDisplayName = '') {
    if (!user || !user.email) return null;
    const uid = user.uid || 'user_' + Date.now();
    const email = user.email.toLowerCase().trim();
    const registry = getRegistry();
    const existing = registry[uid] || registry[email] || {};

    const displayName = explicitDisplayName || user.displayName || existing.displayName || email;
    const photoURL = user.photoURL || existing.photoURL || null;

    const profile = {
      uid: uid,
      email: email,
      displayName: displayName,
      photoURL: photoURL,
      role: 'user',
      status: 'approved',
      workspaceType: 'personal',
      createdAt: existing.createdAt || user.createdAt || new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    registry[uid] = profile;
    registry[email] = profile;
    saveRegistry(registry);

    // Sync profile to Firebase Realtime Database under users/${uid}/profile
    if (typeof SkillSumDB !== 'undefined' && SkillSumDB.getDatabase) {
      const db = SkillSumDB.getDatabase();
      if (db) {
        db.ref(`users/${uid}/profile`).update(profile).catch(err => {
          console.warn('[SkillSumAuth] Profile sync warning:', err.message);
        });
      }
    }

    return profile;
  }

  // Alias for backward compatibility
  function createPendingProfile(user) {
    return createUserProfile(user);
  }

  /**
   * Deprecated in single-user architecture.
   */
  function assignUserRole(requester, targetUid, newRole, targetInstitutionId, assignedClasses = []) {
    throw new Error('Forbidden: User roles have been completely removed. Every registered account is the sole owner of its private workspace.');
  }

  /**
   * Fetch custom token claims from Firebase User
   */
  async function fetchUserClaims(firebaseUser) {
    if (!firebaseUser || typeof firebaseUser.getIdTokenResult !== 'function') {
      return null;
    }
    try {
      const tokenResult = await firebaseUser.getIdTokenResult(true);
      return tokenResult.claims || null;
    } catch (e) {
      return null;
    }
  }

  /**
   * Email/Password Sign-in
   */
  async function loginWithEmail(email, password, onSuccess, onError) {
    const auth = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getAuth() : null;
    if (!auth) {
      const err = new Error('Authentication service is currently unavailable. Please verify your connection.');
      if (onError) onError(err);
      return;
    }
    try {
      const userCredential = await auth.signInWithEmailAndPassword(email, password);
      if (userCredential && userCredential.user) {
        window.SkillSumAnalytics?.logEvent("login", { method: "password" });
        createUserProfile(userCredential.user);
      }
      if (onSuccess) onSuccess(userCredential.user);
    } catch (err) {
      const friendlyMsg = getFriendlyAuthError(err);
      const mappedErr = new Error(friendlyMsg);
      mappedErr.code = err.code;
      if (onError) onError(mappedErr);
      else if (typeof SkillSumNotifications !== 'undefined') {
        SkillSumNotifications.showToast(friendlyMsg, 'error');
      }
    }
  }

  /**
   * Email/Password Registration with optional display name
   */
  async function signupWithEmail(email, password, displayName = '', onSuccess, onError) {
    if (typeof displayName === 'function') {
      onError = onSuccess;
      onSuccess = displayName;
      displayName = '';
    }

    const auth = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getAuth() : null;
    if (!auth) {
      const err = new Error('Authentication service is currently unavailable.');
      if (onError) onError(err);
      return;
    }
    try {
      const userCredential = await auth.createUserWithEmailAndPassword(email, password);
      const user = userCredential.user;
      if (user) {
        window.SkillSumAnalytics?.logEvent("sign_up", { method: "password" });
      }
      if (user && displayName && typeof user.updateProfile === 'function') {
        try {
          await user.updateProfile({ displayName: displayName });
          user.displayName = displayName;
        } catch (e) {}
      }
      createUserProfile(user, displayName);
      if (onSuccess) onSuccess(user);
    } catch (err) {
      const friendlyMsg = getFriendlyAuthError(err);
      const mappedErr = new Error(friendlyMsg);
      mappedErr.code = err.code;
      if (onError) onError(mappedErr);
      else if (typeof SkillSumNotifications !== 'undefined') {
        SkillSumNotifications.showToast(friendlyMsg, 'error');
      }
    }
  }

  /**
   * Google Sign-in with Popup & Automatic Redirect Fallback
   */
  async function signInWithGoogle(onSuccess, onError, options = {}) {
    const auth = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getAuth() : null;
    const provider = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getGoogleProvider() : null;
    if (!auth || !provider) {
      const err = new Error('Google Sign-in service unavailable.');
      if (onError) onError(err);
      return;
    }

    // Native Android/iOS Google Sign-In via Firebase Authentication plugin
    const isNativePlatform = (
      typeof window !== 'undefined' &&
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );

    if (isNativePlatform) {
      try {
        const nativePlugin = window.SkillSumNativeAuth;

        if (!nativePlugin || typeof nativePlugin.signInWithGoogle !== 'function') {
          throw new Error('Native Google Sign-In is unavailable. Please restart the app and try again.');
        }

        const nativeResult = await nativePlugin.signInWithGoogle({
          skipNativeAuth: true
        });

        const nativeCredential = nativeResult && nativeResult.credential;

        if (!nativeCredential || !nativeCredential.idToken) {
          const tokenError = new Error('Google did not return a valid ID token. Please try again.');
          tokenError.code = 'auth/invalid-credential';
          throw tokenError;
        }

        const firebaseCredential = firebase.auth.GoogleAuthProvider.credential(
          nativeCredential.idToken,
          nativeCredential.accessToken || null
        );

        const userCredential = await auth.signInWithCredential(firebaseCredential);

        if (userCredential && userCredential.user) {
          window.SkillSumAnalytics?.logEvent("login", { method: "google" });
          createUserProfile(userCredential.user);
          if (onSuccess) onSuccess(userCredential.user);
        }

        return;
      } catch (err) {
        console.error('[SkillSumAuth] Native Google Sign-In failed:', err);

        const friendlyMsg = err.code
          ? getFriendlyAuthError(err)
          : (err.message || 'Google Sign-In failed. Please try again.');

        const mappedErr = new Error(friendlyMsg);
        mappedErr.code = err.code || 'auth/native-google-sign-in-failed';

        if (onError) onError(mappedErr);
        else if (typeof SkillSumNotifications !== 'undefined') {
          SkillSumNotifications.showToast(friendlyMsg, 'error');
        }

        return;
      }
    }
    if (options.useRedirect) {
      try {
        await auth.signInWithRedirect(provider);
        return;
      } catch (err) {
        if (onError) onError(new Error(getFriendlyAuthError(err)));
        return;
      }
    }

    try {
      const result = await auth.signInWithPopup(provider);
      if (result && result.user) {
        window.SkillSumAnalytics?.logEvent("login", { method: "google" });
        createUserProfile(result.user);
      }
      if (onSuccess) onSuccess(result.user);
    } catch (err) {
      // Auto-fallback to redirect if popup was blocked
      if (err.code === 'auth/popup-blocked' || err.code === 'auth/cancelled-popup-request') {
        try {
          console.warn('[SkillSumAuth] Popup blocked/cancelled. Falling back to redirect flow...');
          await auth.signInWithRedirect(provider);
          return;
        } catch (redirectErr) {
          err = redirectErr;
        }
      }

      const friendlyMsg = getFriendlyAuthError(err);
      const mappedErr = new Error(friendlyMsg);
      mappedErr.code = err.code;
      if (onError) onError(mappedErr);
      else if (typeof SkillSumNotifications !== 'undefined') {
        SkillSumNotifications.showToast(friendlyMsg, 'error');
      }
    }
  }

  /**
   * Check for redirect authentication result on page load
   */
  async function handleRedirectResult(onSuccess, onError) {
    const auth = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getAuth() : null;
    if (!auth || typeof auth.getRedirectResult !== 'function') return null;
    try {
      const result = await auth.getRedirectResult();
      if (result && result.user) {
        window.SkillSumAnalytics?.logEvent("login", { method: "google" });
        createUserProfile(result.user);
        if (onSuccess) onSuccess(result.user);
        return result.user;
      }
    } catch (err) {
      const friendlyMsg = getFriendlyAuthError(err);
      const mappedErr = new Error(friendlyMsg);
      mappedErr.code = err.code;
      if (onError) onError(mappedErr);
    }
    return null;
  }

  /**
   * Send Email Verification Link
   */
  async function sendVerificationEmail(user, actionCodeSettings = null) {
    if (!user || typeof user.sendEmailVerification !== 'function') {
      throw new Error('User object does not support email verification.');
    }
    const defaultSettings = {
      url: (typeof window !== 'undefined' && window.location) ? window.location.origin + '/Login.html' : 'https://skillsum.in/Login.html',
      handleCodeInApp: false
    };
    await user.sendEmailVerification(actionCodeSettings || defaultSettings);
  }

  /**
   * Branded Password Reset Email Dispatch
   */
  async function resetPassword(email, onSuccess, onError, actionCodeSettings = null) {
    const auth = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getAuth() : null;
    if (!auth) {
      const err = new Error('Authentication service not available.');
      if (onError) onError(err);
      return;
    }
    const defaultSettings = {
      url: (typeof window !== 'undefined' && window.location) ? window.location.origin + '/Login.html' : 'https://skillsum.in/Login.html',
      handleCodeInApp: false
    };
    const settings = actionCodeSettings || defaultSettings;
    try {
      await auth.sendPasswordResetEmail(email.trim(), settings);
      if (onSuccess) onSuccess();
      else if (typeof SkillSumNotifications !== 'undefined') {
        SkillSumNotifications.showToast('Password reset link sent to ' + email, 'success');
      }
    } catch (err) {
      const friendlyMsg = getFriendlyAuthError(err);
      const mappedErr = new Error(friendlyMsg);
      mappedErr.code = err.code;
      if (onError) onError(mappedErr);
      else if (typeof SkillSumNotifications !== 'undefined') {
        SkillSumNotifications.showToast(friendlyMsg, 'error');
      }
    }
  }

  /**
   * Update Profile data in local registry, Firebase Auth user, and Realtime Database
   */
  async function updateProfile(uid, profileData = {}) {
    if (!uid) throw new Error('UID is required to update profile.');
    const registry = getRegistry();
    const existing = registry[uid] || {};
    const updated = {
      ...existing,
      ...profileData,
      uid: uid,
      updatedAt: new Date().toISOString()
    };
    registry[uid] = updated;
    if (updated.email) {
      registry[updated.email.toLowerCase()] = updated;
    }
    saveRegistry(registry);

    // Update Firebase Auth user if available
    const auth = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getAuth() : null;
    const currentUser = auth ? auth.currentUser : null;
    if (currentUser && currentUser.uid === uid) {
      const updates = {};
      if (profileData.displayName !== undefined) updates.displayName = profileData.displayName;
      if (profileData.photoURL !== undefined) updates.photoURL = profileData.photoURL || null;
      if (Object.keys(updates).length > 0 && typeof currentUser.updateProfile === 'function') {
        try {
          await currentUser.updateProfile(updates);
        } catch (e) {
          console.warn('[SkillSumAuth] Auth updateProfile warning:', e.message);
        }
      }
    }

    // Sync to Realtime Database users/${uid}/profile
    if (typeof SkillSumDB !== 'undefined' && SkillSumDB.getDatabase) {
      const db = SkillSumDB.getDatabase();
      if (db) {
        try {
          await db.ref(`users/${uid}/profile`).update({
            displayName: updated.displayName || '',
            photoURL: updated.photoURL || null,
            phone: updated.phone || '',
            instituteName: updated.instituteName || '',
            updatedAt: updated.updatedAt
          });
        } catch (err) {
          console.warn('[SkillSumAuth] Database profile update warning:', err.message);
        }
      }
    }

    return updated;
  }

  /**
   * Change Password for Email/Password Authenticated User
   */
  async function changePassword(currentPassword, newPassword) {
    if (!currentPassword) throw new Error('Current password is required.');
    if (!newPassword || newPassword.length < 6) throw new Error('New password must be at least 6 characters.');
    if (currentPassword === newPassword) throw new Error('New password must be different from current password.');

    const auth = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getAuth() : null;
    const user = auth ? auth.currentUser : null;
    if (!user) throw new Error('No active user session found.');
    if (!user.email) throw new Error('No email associated with this account.');

    const isGoogleOnly = user.providerData && user.providerData.some(p => p.providerId === 'google.com') && !user.providerData.some(p => p.providerId === 'password');
    if (isGoogleOnly) {
      throw new Error('This account is signed in via Google OAuth. Please manage your security and passwords in your Google Account settings.');
    }

    try {
      if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth.EmailAuthProvider) {
        const cred = firebase.auth.EmailAuthProvider.credential(user.email, currentPassword);
        await user.reauthenticateWithCredential(cred);
      }
      await user.updatePassword(newPassword);
      return true;
    } catch (err) {
      const friendly = getFriendlyAuthError(err);
      const e = new Error(friendly);
      e.code = err.code;
      throw e;
    }
  }

  /**
   * Update Account Email Address with Reauthentication
   */
  async function updateEmail(newEmail, currentPassword) {
    const cleanEmail = String(newEmail || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    if (!currentPassword) {
      throw new Error('Current password is required to verify your identity.');
    }

    const auth = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getAuth() : null;
    const user = auth ? auth.currentUser : null;
    if (!user) throw new Error('No active user session found.');

    const isGoogleOnly = user.providerData && user.providerData.some(p => p.providerId === 'google.com') && !user.providerData.some(p => p.providerId === 'password');
    if (isGoogleOnly) {
      throw new Error('This account is signed in via Google OAuth. Email updates are managed through your Google Account.');
    }

    if (user.email && cleanEmail === user.email.toLowerCase()) {
      throw new Error('New email address must be different from your current email.');
    }

    try {
      if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth.EmailAuthProvider) {
        const cred = firebase.auth.EmailAuthProvider.credential(user.email, currentPassword);
        await user.reauthenticateWithCredential(cred);
      }

      let requiresVerification = false;
      if (typeof user.verifyBeforeUpdateEmail === 'function') {
        await user.verifyBeforeUpdateEmail(cleanEmail);
        requiresVerification = true;
      } else {
        await user.updateEmail(cleanEmail);
      }

      // Update local registry & DB
      const registry = getRegistry();
      if (registry[user.uid]) {
        registry[user.uid].email = cleanEmail;
        registry[cleanEmail] = registry[user.uid];
        saveRegistry(registry);
      }

      if (typeof SkillSumDB !== 'undefined' && SkillSumDB.getDatabase) {
        const db = SkillSumDB.getDatabase();
        if (db && !requiresVerification) {
          await db.ref(`users/${user.uid}/profile`).update({
            email: cleanEmail,
            updatedAt: new Date().toISOString()
          });
        }
      }

      return { requiresVerification, email: cleanEmail };
    } catch (err) {
      const friendly = getFriendlyAuthError(err);
      const e = new Error(friendly);
      e.code = err.code;
      throw e;
    }
  }

  /**
   * Sign Out & Session Invalidation
   */
  async function signOut(onSuccess) {
    const auth = (typeof SkillSumDB !== 'undefined') ? SkillSumDB.getAuth() : null;
    if (auth) {
      try {
        await auth.signOut();
      } catch (e) {
        console.warn('[SkillSumAuth] SignOut warning:', e.message);
      }
    }
    if (onSuccess) onSuccess();
  }

  /**
   * Universal User Name Resolution
   * Resolves Google displayName, email registration displayName, or email fallback
   */
  function getResolvedDisplayName(user, profile) {
    if (!user && !profile) return '';
    if (user && user.displayName && String(user.displayName).trim()) {
      return String(user.displayName).trim();
    }
    if (profile) {
      if (profile.displayName && String(profile.displayName).trim()) {
        return String(profile.displayName).trim();
      }
      if (profile.profile && profile.profile.displayName && String(profile.profile.displayName).trim()) {
        return String(profile.profile.displayName).trim();
      }
    }
    if (user && user.uid) {
      const reg = getRegistry();
      const entry = reg[user.uid] || (user.email ? reg[user.email.toLowerCase()] : null);
      if (entry && entry.displayName && String(entry.displayName).trim()) {
        return String(entry.displayName).trim();
      }
    }
    if (user && user.email) return user.email;
    if (profile && profile.email) return profile.email;
    return '';
  }

  return {
    getResolvedDisplayName,
    determineUserRole,
    determineUserStatus,
    createPendingProfile,
    createUserProfile,
    updateProfile,
    changePassword,
    updateEmail,
    getFriendlyAuthError,
    resetPassword,
    sendVerificationEmail,
    assignUserRole,
    fetchUserClaims,
    getRegistry,
    loginWithEmail,
    signupWithEmail,
    signInWithGoogle,
    handleRedirectResult,
    signOut
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = SkillSumAuth;
}
