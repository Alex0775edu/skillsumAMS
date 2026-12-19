import { registerPlugin } from '@capacitor/core';

// Native-only registration: intentionally no Firebase Web SDK import.
const FirebaseAnalytics = registerPlugin('FirebaseAnalytics');

const isNative =
  typeof window !== 'undefined' &&
  window.Capacitor &&
  typeof window.Capacitor.isNativePlatform === 'function' &&
  window.Capacitor.isNativePlatform();

window.SkillSumAnalytics = {
  async logEvent(name, params = {}) {
    if (!isNative || typeof name !== 'string' || !name) return;

    try {
      await FirebaseAnalytics.logEvent({ name, params });
    } catch (error) {
      console.warn('[SkillSumAnalytics] Event logging failed:', error);
    }
  }
};
