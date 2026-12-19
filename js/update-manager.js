(function () {
  'use strict';

  const BRIDGE = () => window.SkillSumNativeBridge;
  const DISMISS_KEY = 'skillsum_update_dismissed_v2';

  let updateInfo = null;
  let isMandatory = false;
  let isDownloading = false;
  let isVerified = false;
  let permissionPending = false;
  let initialized = false;

  function isAndroidNative() {
    return !!(BRIDGE() && typeof BRIDGE().getAppVersion === 'function');
  }

  function getElement(id) {
    return document.getElementById(id);
  }

  function safeText(id, value) {
    const el = getElement(id);
    if (el) el.textContent = value || '';
  }

  function isValidMetadata(data) {
    if (!data || typeof data !== 'object') return false;

    const versionCode = Number(data.versionCode);
    const minimumVersionCode = Number(data.minimumVersionCode || 0);

    if (!Number.isInteger(versionCode) || versionCode < 1) return false;
    if (!Number.isInteger(minimumVersionCode) || minimumVersionCode < 0) return false;
    if (typeof data.latestVersion !== 'string' || !data.latestVersion.trim()) return false;
    if (typeof data.downloadUrl !== 'string') return false;
    if (!/^[a-f0-9]{64}$/i.test(data.sha256 || '')) return false;

    try {
      const url = new URL(data.downloadUrl);
      const host = url.hostname.toLowerCase();

      if (url.protocol !== 'https:') return false;
      if (!(host === 'skillsum.in' || host.endsWith('.skillsum.in') || host === 'github.com')) return false;
    } catch (_) {
      return false;
    }

    return typeof data.mandatory === 'boolean';
  }

  function createModal() {
    if (getElement('app-update-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'app-update-modal';
    modal.className = 'modal-overlay';

    modal.innerHTML = `
      <div class="modal-dialog" role="dialog"
           aria-modal="true" aria-labelledby="app-update-title">
        <div class="modal-header">
          <div class="modal-title" id="app-update-title">
            <i class="fas fa-cloud-download-alt"></i> App Update Available
          </div>
        </div>
        <div class="modal-body">
          <div style="text-align:center;padding:8px 0 18px">
            <i class="fas fa-mobile-alt"
               style="font-size:42px;color:var(--primary-600)"></i>
          </div>
          <h3 id="app-update-version" style="text-align:center;margin-bottom:12px"></h3>
          <p id="app-update-notes"
             style="white-space:pre-wrap;color:var(--text-secondary);line-height:1.6"></p>
          <div id="app-update-status" role="status"
               aria-live="polite" style="margin-top:18px;font-size:0.9rem"></div>
        </div>
        <div class="modal-footer" style="flex-wrap:wrap">
          <button type="button" class="btn btn-secondary"
                  id="app-update-later">Later</button>
          <button type="button" class="btn btn-primary"
                  id="app-update-action">
            <i class="fas fa-download"></i> Update Now
          </button>
        </div>
      </div>`;

    document.body.appendChild(modal);

    getElement('app-update-later').addEventListener('click', dismissUpdate);
    getElement('app-update-action').addEventListener('click', handleAction);

    modal.addEventListener('click', function (event) {
      if (event.target === modal && !isMandatory && !isDownloading) {
        dismissUpdate();
      }
    });
  }

  function showModal() {
    const modal = getElement('app-update-modal');
    if (modal) modal.classList.add('active');
  }

  function hideModal() {
    const modal = getElement('app-update-modal');
    if (modal) modal.classList.remove('active');
  }

  function dismissUpdate() {
    if (isMandatory || isDownloading) return;

    try {
      localStorage.setItem(DISMISS_KEY, String(updateInfo.versionCode));
    } catch (_) {}

    hideModal();
  }

  function setStatus(message, type) {
    const el = getElement('app-update-status');
    if (!el) return;

    el.textContent = message || '';
    el.style.color = type === 'error'
      ? 'var(--status-absent)'
      : 'var(--text-secondary)';
  }

  function setAction(label, disabled) {
    const button = getElement('app-update-action');
    if (!button) return;

    button.textContent = label;
    button.disabled = !!disabled;
  }

  function displayUpdate(data, installedVersion) {
    updateInfo = data;
    isMandatory = data.mandatory ||
      installedVersion < Number(data.minimumVersionCode || 0);

    createModal();

    safeText('app-update-version', 'Version ' + data.latestVersion);
    safeText(
      'app-update-notes',
      data.releaseNotes || 'Performance improvements and bug fixes.'
    );

    const later = getElement('app-update-later');
    if (later) later.style.display = isMandatory ? 'none' : '';

    setStatus(
      isMandatory
        ? 'This update is required. Please install the latest version.'
        : 'A newer version of SkillSum Attendance is available.',
      'normal'
    );

    setAction('Update Now', false);
    showModal();
  }

  async function checkForUpdate() {
    const updatePanel = (status, installed, latest) => {
      safeText('app-update-installed-version', installed || 'Unavailable');
      safeText('app-update-latest-version', latest || 'Not checked');
      safeText('app-update-check-status', status);
    };

    if (!isAndroidNative()) {
      updatePanel(
        'Update checking is available only in the Android app.',
        'Not available',
        'Not available'
      );
      return { ok: false, reason: 'android_only' };
    }

    updatePanel('Checking for updates...', 'Reading version...', 'Checking...');

    try {
      const bridge = BRIDGE();
      const versionInfo = JSON.parse(bridge.getAppVersion() || '{}');

      if (
        versionInfo.platform !== 'android' ||
        !Number.isInteger(Number(versionInfo.versionCode)) ||
        Number(versionInfo.versionCode) < 1
      ) {
        updatePanel('Unable to read installed app version.', 'Unknown', 'Not checked');
        return { ok: false, reason: 'version_unavailable' };
      }

      const installedVersion = Number(versionInfo.versionCode);
      const installedLabel =
        (versionInfo.versionName || 'Installed') +
        ' (Code ' + installedVersion + ')';

      updatePanel('Connecting to update server...', installedLabel, 'Checking...');

      if (
        typeof SkillSumDB === 'undefined' ||
        !SkillSumDB.isAvailable()
      ) {
        updatePanel('Update check failed: database unavailable.', installedLabel, 'Unavailable');
        return { ok: false, reason: 'database_unavailable' };
      }

      const snapshot = await SkillSumDB.getDatabase()
        .ref('appUpdate')
        .once('value');

      const data = snapshot.val();

      if (!isValidMetadata(data)) {
        updatePanel('Update check failed: invalid update information.', installedLabel, 'Unavailable');
        return { ok: false, reason: 'invalid_metadata' };
      }

      const latestVersion = Number(data.versionCode);
      const latestLabel =
        data.latestVersion + ' (Code ' + latestVersion + ')';

      if (latestVersion <= installedVersion) {
        updatePanel('Your app is up to date.', installedLabel, latestLabel);
        return { ok: true, status: 'up_to_date' };
      }

      updatePanel('A new update is available!', installedLabel, latestLabel);

      const mandatory = data.mandatory ||
        installedVersion < Number(data.minimumVersionCode || 0);

      if (!mandatory) {
        try {
          if (localStorage.getItem(DISMISS_KEY) === String(latestVersion)) {
            return { ok: true, status: 'update_available_dismissed' };
          }
        } catch (_) {}
      }

      displayUpdate(data, installedVersion);
      return { ok: true, status: 'update_available' };

    } catch (error) {
      console.warn('[SkillSum Update] Check skipped:', error);
      updatePanel('Update check failed. Please try again.', 'Version check failed', 'Unavailable');
      return { ok: false, reason: 'check_failed' };
    }
  }

  function handleAction() {
    if (!updateInfo || isDownloading) return;

    const bridge = BRIDGE();

    if (permissionPending && isVerified) {
      try {
        setStatus('Opening Android installer...', 'normal');
        bridge.installUpdate();
      } catch (error) {
        setStatus(error.message || 'Installation could not start.', 'error');
      }
      return;
    }

    if (isVerified) {
      try {
        bridge.installUpdate();
      } catch (error) {
        setStatus(error.message || 'Installation failed.', 'error');
      }
      return;
    }

    isDownloading = true;
    setAction('Downloading...', true);
    setStatus('Downloading and verifying APK. Please wait...', 'normal');

    try {
      bridge.downloadUpdate(
        updateInfo.downloadUrl,
        updateInfo.sha256,
        Number(updateInfo.versionCode)
      );
    } catch (error) {
      isDownloading = false;
      setAction('Retry Download', false);
      setStatus(error.message || 'Download could not start.', 'error');
    }
  }

  function handleNativeEvent(event) {
    const detail = event.detail || {};
    const status = detail.status;
    const message = detail.message || '';

    switch (status) {
      case 'download_success':
        isDownloading = false;
        isVerified = true;
        permissionPending = false;
        setStatus('APK verified successfully. Ready to install.', 'normal');
        setAction('Install Update', false);
        break;

      case 'download_error':
        isDownloading = false;
        isVerified = false;
        setStatus(message || 'Download failed. Please retry.', 'error');
        setAction('Retry Download', false);
        break;

      case 'permission_required':
        isDownloading = false;
        permissionPending = true;
        setStatus(
          'Allow "Install unknown apps" for SkillSum Attendance in Android settings. Return here and tap Continue Installation.',
          'normal'
        );
        setAction('Continue Installation', false);
        break;

      case 'install_started':
        setStatus('Android installer opened. Complete installation there.', 'normal');
        setAction('Installer Opened', true);
        break;

      case 'error':
        isDownloading = false;
        setStatus(message || 'An installation error occurred.', 'error');
        setAction(isVerified ? 'Retry Installation' : 'Retry Download', false);
        break;
    }
  }

  function init() {
    if (initialized || !isAndroidNative()) return;

    initialized = true;
    window.addEventListener('skillsum:update-native', handleNativeEvent);

    checkForUpdate();
  }

  window.SkillSumUpdateManager = {
    checkForUpdate: checkForUpdate,
    init: init
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();