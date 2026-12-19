/**
 * SkillSum Innovations - Attendance Management System
 * In-app update check (web + Android WebView).
 *
 * Reads the latest release from GitHub Releases (public API, no token), compares
 * it with this build's version, and shows a small dismissible banner when a
 * newer build exists. It never blocks the app: every failure path is silent.
 *
 * Version source: window.SKILLSUM_APP_VERSION (set by the Android build if
 * needed), otherwise APP_VERSION below. Keep APP_VERSION in step with
 * android/app/build.gradle versionName.
 */
(function () {
  'use strict';

  var APP_VERSION = '1.2.4';
  var RELEASES_API = 'https://api.github.com/repos/Alex0775edu/SkillSum-Attendance-Releases/releases/latest';
  var RELEASES_PAGE = 'https://github.com/Alex0775edu/SkillSum-Attendance-Releases/releases/latest';
  var CACHE_KEY = 'skillsum_update_check_v1';
  var DISMISS_KEY = 'skillsum_update_dismissed_v1';
  var CHECK_TTL_MS = 6 * 60 * 60 * 1000;      // ask GitHub at most every 6 hours
  var FAIL_TTL_MS = 60 * 60 * 1000;           // after a failure wait an hour
  var DISMISS_TTL_MS = 24 * 60 * 60 * 1000;   // "baad me" hides this version for a day

  function currentVersion() {
    var v = (typeof window !== 'undefined' && window.SKILLSUM_APP_VERSION) ? window.SKILLSUM_APP_VERSION : APP_VERSION;
    return String(v || '').trim();
  }

  function parseVersion(text) {
    var m = String(text || '').trim().match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
    if (!m) return null;
    return [parseInt(m[1], 10) || 0, parseInt(m[2], 10) || 0, parseInt(m[3], 10) || 0];
  }

  function isNewer(latest, current) {
    for (var i = 0; i < 3; i++) {
      if (latest[i] > current[i]) return true;
      if (latest[i] < current[i]) return false;
    }
    return false;
  }

  function readStore(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage full or disabled: the check still works, it just is not cached */
    }
  }

  function openDownload(url) {
    var target = url || RELEASES_PAGE;
    try {
      if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
        // Capacitor hands _system to the device browser
        var win = window.open(target, '_system');
        if (!win) window.location.href = target;
        return;
      }
    } catch (e) { /* fall through to normal open */ }
    window.open(target, '_blank', 'noopener');
  }

  function hideBanner() {
    var el = document.getElementById('skillsum-update-banner');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function showBanner(latestTag, releaseUrl) {
    if (document.getElementById('skillsum-update-banner')) return;

    var banner = document.createElement('div');
    banner.id = 'skillsum-update-banner';
    banner.setAttribute('role', 'status');
    banner.style.cssText = [
      'position:fixed',
      'left:12px',
      'right:12px',
      'bottom:calc(12px + env(safe-area-inset-bottom, 0px))',
      'z-index:2147483000',
      'display:flex',
      'align-items:center',
      'gap:10px',
      'flex-wrap:wrap',
      'padding:12px 14px',
      'border-radius:14px',
      'background:#065F46',
      'color:#ffffff',
      'box-shadow:0 12px 28px rgba(2,32,24,0.28)',
      'font-family:inherit',
      'font-size:0.86rem',
      'line-height:1.35'
    ].join(';');

    var text = document.createElement('div');
    text.style.cssText = 'flex:1 1 180px;min-width:0;';
    text.innerHTML = '<strong style="font-weight:700;">Naya version available hai (' + latestTag + ')</strong>' +
      '<div style="opacity:0.85;font-size:0.78rem;margin-top:2px;">Abhi aap ' + currentVersion() + ' pe hain</div>';

    var download = document.createElement('button');
    download.type = 'button';
    download.textContent = 'Download';
    download.style.cssText = 'flex:0 0 auto;padding:9px 14px;border-radius:10px;border:0;background:#ffffff;color:#065F46;font-weight:700;font-size:0.82rem;cursor:pointer;';
    download.addEventListener('click', function () { openDownload(releaseUrl); });

    var later = document.createElement('button');
    later.type = 'button';
    later.textContent = 'Baad me';
    later.setAttribute('aria-label', 'Update banner band karo');
    later.style.cssText = 'flex:0 0 auto;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.45);background:transparent;color:#ffffff;font-size:0.82rem;cursor:pointer;';
    later.addEventListener('click', function () {
      writeStore(DISMISS_KEY, { version: latestTag, at: Date.now() });
      hideBanner();
    });

    banner.appendChild(text);
    banner.appendChild(download);
    banner.appendChild(later);
    document.body.appendChild(banner);
  }

  function maybeShow(latestTag, releaseUrl) {
    var current = parseVersion(currentVersion());
    var latest = parseVersion(latestTag);
    if (!current || !latest || !isNewer(latest, current)) return false;

    var dismissed = readStore(DISMISS_KEY);
    if (dismissed && dismissed.version === latestTag && (Date.now() - (dismissed.at || 0)) < DISMISS_TTL_MS) {
      return false;
    }

    showBanner(latestTag, releaseUrl);
    return true;
  }

  function check(force) {
    var cached = readStore(CACHE_KEY);
    var now = Date.now();

    if (!force && cached && cached.checkedAt && (now - cached.checkedAt) < (cached.ok ? CHECK_TTL_MS : FAIL_TTL_MS)) {
      if (cached.ok && cached.tag) return Promise.resolve(maybeShow(cached.tag, cached.url));
      return Promise.resolve(false);
    }

    if (typeof fetch !== 'function') return Promise.resolve(false);

    var controller = null;
    var timer = null;
    var opts = { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' };

    try {
      if (typeof AbortController === 'function') {
        controller = new AbortController();
        opts.signal = controller.signal;
        timer = setTimeout(function () { controller.abort(); }, 8000);
      }
    } catch (e) { /* no AbortController: rely on the browser timeout */ }

    return fetch(RELEASES_API, opts)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (timer) clearTimeout(timer);
        if (!data || typeof data.tag_name !== 'string' || data.draft) throw new Error('bad payload');
        var tag = data.tag_name.trim();
        var url = (typeof data.html_url === 'string' && data.html_url) ? data.html_url : RELEASES_PAGE;
        writeStore(CACHE_KEY, { checkedAt: Date.now(), ok: true, tag: tag, url: url });
        return maybeShow(tag, url);
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        // Silent by design: offline, rate limited, blocked or an odd answer all end here.
        writeStore(CACHE_KEY, { checkedAt: Date.now(), ok: false });
        return false;
      });
  }

  window.SkillSumUpdateCheck = { check: check, currentVersion: currentVersion, appVersion: APP_VERSION };

  function boot() {
    // Wait until the app has painted, and never let the check delay anything.
    setTimeout(function () {
      try { check(false); } catch (e) { /* never surface an update-check error */ }
    }, 2500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
