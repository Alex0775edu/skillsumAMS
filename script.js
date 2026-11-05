/**
 * SkillSum Innovations - Attendance Management System
 * Compatibility Gateway
 * 
 * Proxies calls to the modernized modular controllers (SkillSumApp, SkillSumDB, SkillSumReports)
 */

console.log('[SkillSum AMS] Compatibility gateway initialized.');

window.addEventListener('DOMContentLoaded', () => {
  if (typeof SkillSumApp !== 'undefined' && SkillSumApp.init) {
    // Already handled by app.js
  }
});
