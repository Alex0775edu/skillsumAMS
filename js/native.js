/**
 * SkillSum Innovations - Attendance Management System
 * Native shell integration (Capacitor Android / iOS).
 *
 * Loaded after app.js. Everything here is a no-op in a normal browser.
 * - Hardware back button: close an open modal, otherwise go back to the
 *   dashboard, and only exit the app from the dashboard. Without this the
 *   Android back button closes the app from any screen.
 * - Status bar: match the app header colour.
 *
 * Requires the @capacitor/app plugin (see BUILD.md). If it is missing the
 * back button keeps Capacitor's default behaviour and nothing breaks.
 */
(function () {
  'use strict';

  const cap = (typeof window !== 'undefined') ? window.Capacitor : null;
  const isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  if (!isNative) return;

  const plugins = (cap && cap.Plugins) || {};

  function closeOpenOverlay() {
    const openModal = document.querySelector('.modal.active, .modal.open, .modal.show');
    if (openModal) {
      const closeBtn = openModal.querySelector('[data-close], .modal-close, .btn-close');
      if (closeBtn) {
        closeBtn.click();
        return true;
      }
      openModal.classList.remove('active', 'open', 'show');
      return true;
    }

    const drawer = document.querySelector('.notification-drawer.open, .notification-drawer.active');
    if (drawer) {
      drawer.classList.remove('open', 'active');
      return true;
    }

    if (document.body.classList.contains('sidebar-open')) {
      document.body.classList.remove('sidebar-open');
      const sidebar = document.querySelector('.app-sidebar');
      if (sidebar) sidebar.classList.remove('mobile-open');
      return true;
    }

    return false;
  }

  function currentView() {
    const active = document.querySelector('.view-section.active');
    return active ? active.id : '';
  }

  async function goToDashboard() {
    if (window.SkillSumApp && typeof window.SkillSumApp.switchView === 'function') {
      window.SkillSumApp.switchView('dashboard');
      return true;
    }
    return false;
  }

  async function registerBackButton() {
    const App = plugins.App;
    if (!App || typeof App.addListener !== 'function') {
      console.warn('[SkillSum Native] App plugin missing: back button uses the default behaviour. Run npm install @capacitor/app and npx cap sync android.');
      return;
    }

    App.addListener('backButton', async () => {
      if (closeOpenOverlay()) return;

      const view = currentView();
      if (view && view !== 'view-dashboard' && view !== 'dashboard') {
        if (await goToDashboard()) return;
      }

      // Already on the dashboard with nothing open: leave the app
      if (typeof App.exitApp === 'function') {
        App.exitApp();
      } else if (typeof App.minimizeApp === 'function') {
        App.minimizeApp();
      }
    });
  }

  function paintStatusBar() {
    const StatusBar = plugins.StatusBar;
    if (!StatusBar) return;
    try {
      if (typeof StatusBar.setBackgroundColor === 'function') {
        StatusBar.setBackgroundColor({ color: '#047857' });
      }
      if (typeof StatusBar.setStyle === 'function') {
        StatusBar.setStyle({ style: 'DARK' });
      }
    } catch (e) {
      /* Status bar plugin not installed: the Android theme handles it */
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    registerBackButton();
    paintStatusBar();
  });
})();
