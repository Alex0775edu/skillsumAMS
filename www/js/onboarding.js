/**
 * SkillSum Innovations - Attendance Management System
 * Interactive Onboarding & Universal Guided Product Tour Engine
 * Version: 2.3.0
 */

const SkillSumOnboarding = (function() {
  'use strict';

  // State
  let currentStepIndex = 0;
  let activeTourSteps = [];
  let isTourRunning = false;
  let activeUser = null;
  let overlayContainer = null;
  let highlightBox = null;
  let popoverEl = null;

  // Master Step Catalog
  const ALL_STEPS = [
    {
      id: 'step-dashboard',
      target: '#view-dashboard .view-header',
      fallbackTarget: '#view-dashboard',
      view: 'dashboard',
      title: 'Executive Universal Dashboard',
      desc: 'Real-time metrics: Total Members, Present Today, Absent, Late Arrivals, WFH, and cumulative percentage turnout across all branches and groups.',
      roles: ['user', 'super_admin', 'admin', 'teacher', 'demo_admin'],
      placement: 'bottom'
    },
    {
      id: 'step-sidebar',
      target: '#app-sidebar .sidebar-nav',
      fallbackTarget: '#app-sidebar',
      view: 'dashboard',
      title: 'Multi-Purpose Navigation',
      desc: 'Seamlessly switch between Smart Attendance, Member Directory, Reports & Analytics, Leaves & Calendar, and Organization Hierarchy Settings.',
      roles: ['user', 'super_admin', 'admin', 'teacher', 'demo_admin'],
      placement: 'right'
    },
    {
      id: 'step-students',
      target: '#view-students .attendance-toolbar',
      fallbackTarget: '#view-students',
      view: 'students',
      title: 'Members Directory & Filters',
      desc: 'Search, filter, and manage members by branch, department, class, and batch. Dynamic labels adapt to your chosen organization type.',
      roles: ['user', 'super_admin', 'admin', 'teacher', 'demo_admin'],
      placement: 'bottom'
    },
    {
      id: 'step-add-student',
      target: '#view-students .view-actions',
      fallbackTarget: '#view-students',
      view: 'students',
      title: 'Member Enrollment & Bulk CSV Import',
      desc: 'Add individual members or onboard entire departments and batches at once using Excel (.xlsx) or CSV bulk file uploads.',
      roles: ['user', 'super_admin', 'admin', 'teacher', 'demo_admin'],
      placement: 'bottom'
    },
    {
      id: 'step-attendance-toolbar',
      target: '#view-attendance .attendance-toolbar',
      fallbackTarget: '#view-attendance',
      view: 'attendance',
      title: 'Universal Attendance Console',
      desc: 'Select Branch, Department/Class, Session, and Date. Use "Mark All Present" or "Mark All WFH" for instant single-click batch recording.',
      roles: ['user', 'super_admin', 'admin', 'teacher', 'demo_admin'],
      placement: 'bottom'
    },
    {
      id: 'step-attendance-statuses',
      target: '#view-attendance .app-table',
      fallbackTarget: '#view-attendance .table-responsive',
      view: 'attendance',
      title: 'Multi-Status Toggles & Tamper Locking',
      desc: 'Toggle P (Present), A (Absent), L (Late), HD (Half Day), LV (Leave), or WFH (Work From Home). You can lock attendance dates to prevent accidental changes.',
      roles: ['user', 'super_admin', 'admin', 'teacher', 'demo_admin'],
      placement: 'top'
    },
    {
      id: 'step-reports',
      target: '#view-reports .view-actions',
      fallbackTarget: '#view-reports',
      view: 'reports',
      title: 'Official Reports & Multi-Format Exports',
      desc: 'Generate official attendance summaries and export print-ready PDF reports with the SkillSum letterhead, Excel workbooks (.xlsx), or CSV files.',
      roles: ['user', 'super_admin', 'admin', 'teacher', 'demo_admin'],
      placement: 'bottom'
    },
    {
      id: 'step-notifications',
      target: '#theme-toggle-btn',
      fallbackTarget: '.header-right',
      view: 'dashboard',
      title: 'Theme, Activity & Alerts Center',
      desc: 'Toggle between clean light and dark modes, monitor instant low-attendance alerts, and review chronological audit trails.',
      roles: ['user', 'super_admin', 'admin', 'teacher', 'demo_admin'],
      placement: 'bottom'
    },
    {
      id: 'step-settings-rbac',
      target: '#card-hierarchy-management',
      fallbackTarget: '#view-settings',
      view: 'settings',
      title: 'Organization Setup & Hierarchy Settings',
      desc: 'Select your organization type (School, College, Coaching, Company, Factory), manage multi-branch hierarchies, and create full disaster recovery backups.',
      roles: ['user', 'super_admin', 'admin', 'teacher', 'demo_admin'],
      placement: 'top'
    }
  ];

  /**
   * Safe user-specific storage key generator
   */
  function getStorageKey(user) {
    if (!user) return 'skillsum_tour_guest';
    const id = (user.uid || user.email || 'guest').toLowerCase().replace(/[^a-z0-9]/g, '_');
    return `skillsum_tour_${id}`;
  }

  function isTourCompleted(user) {
    if (typeof localStorage === 'undefined') return false;
    const key = getStorageKey(user);
    return localStorage.getItem(key) === 'completed';
  }

  function isTourSkipped(user) {
    if (typeof localStorage === 'undefined') return false;
    const key = getStorageKey(user);
    return localStorage.getItem(key) === 'skipped';
  }

  function markTourCompleted(user) {
    if (typeof localStorage === 'undefined') return;
    const key = getStorageKey(user);
    localStorage.setItem(key, 'completed');
  }

  function markTourSkipped(user) {
    if (typeof localStorage === 'undefined') return;
    const key = getStorageKey(user);
    localStorage.setItem(key, 'skipped');
  }

  function resetTourProgress(user) {
    if (typeof localStorage === 'undefined') return;
    const key = getStorageKey(user);
    localStorage.removeItem(key);
    if (typeof SkillSumApp !== 'undefined' && SkillSumApp.showToast) {
      SkillSumApp.showToast('Product tour progress reset. You will see the guided tour on your next visit.', 'info');
    }
  }

  /**
   * First Login Detection
   */
  function checkFirstLogin(user, role) {
    activeUser = user;
    if (!user) return;
    if (!isTourCompleted(user) && !isTourSkipped(user)) {
      setTimeout(() => {
        showWelcomeModal(user, role);
      }, 700);
    }
  }

  /**
   * First-Login Welcome Modal
   */
  function showWelcomeModal(user, role = 'admin') {
    let modal = document.getElementById('tour-welcome-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'tour-welcome-modal';
      modal.className = 'tour-welcome-modal-overlay';
      modal.innerHTML = `
        <div class="tour-welcome-card">
          <div class="tour-welcome-header">
            <img src="images/logo/skillsum_logo.png" alt="SkillSum Innovations" class="tour-welcome-logo">
            <span class="badge" style="background: var(--primary-100); color: var(--primary-800); font-weight: 700; text-transform: uppercase;">Universal AMS v2.3</span>
          </div>
          <h2 class="tour-welcome-title">Welcome to SkillSum Attendance!</h2>
          <p class="tour-welcome-subtitle">
            Innovate. Build. Grow. &bull; Your universal, multi-organization attendance and directory management platform.
          </p>
          <div style="background: var(--bg-muted); border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 20px; font-size: 0.85rem; color: var(--text-muted); text-align: left;">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
              <i class="fas fa-check-circle" style="color: var(--primary-600);"></i>
              <span>Universal Organization Support (Schools, Colleges, Companies &amp; Institutes)</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
              <i class="fas fa-check-circle" style="color: var(--primary-600);"></i>
              <span>Multi-Branch, Department, Batch &amp; Shift Hierarchies</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <i class="fas fa-check-circle" style="color: var(--primary-600);"></i>
              <span>Strict UID-Based Cloud Data Privacy &amp; Offline Synchronization</span>
            </div>
          </div>
          <div class="tour-welcome-actions">
            <button class="btn btn-primary btn-lg" id="btn-start-tour" style="width: 100%;">
              <i class="fas fa-play-circle"></i> Start Guided Tour
            </button>
            <div style="display: flex; gap: 10px; width: 100%;">
              <button class="btn btn-secondary" id="btn-explore-myself" style="flex: 1;">
                Explore Myself
              </button>
              <button class="btn btn-outline-danger" id="btn-skip-permanently" style="flex: 1;">
                Don't Show Again
              </button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById('btn-start-tour').addEventListener('click', () => {
        modal.classList.remove('active');
        startTour(role);
      });

      document.getElementById('btn-explore-myself').addEventListener('click', () => {
        modal.classList.remove('active');
        markTourSkipped(user);
      });

      document.getElementById('btn-skip-permanently').addEventListener('click', () => {
        modal.classList.remove('active');
        markTourCompleted(user);
      });
    }

    modal.classList.add('active');
  }

  /**
   * Create Tour DOM Elements
   */
  function ensureTourDOM() {
    if (!overlayContainer) {
      overlayContainer = document.createElement('div');
      overlayContainer.className = 'tour-overlay-container';

      highlightBox = document.createElement('div');
      highlightBox.className = 'tour-highlight-box';

      popoverEl = document.createElement('div');
      popoverEl.className = 'tour-popover';
      popoverEl.setAttribute('tabindex', '0');
      popoverEl.setAttribute('role', 'dialog');

      overlayContainer.appendChild(highlightBox);
      overlayContainer.appendChild(popoverEl);
      document.body.appendChild(overlayContainer);

      // Keyboard navigation
      document.addEventListener('keydown', handleKeyNavigation);
    }
  }

  function handleKeyNavigation(e) {
    if (!isTourRunning) return;
    if (e.key === 'Escape') {
      exitTour();
    } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      nextStep();
    } else if (e.key === 'ArrowLeft') {
      prevStep();
    }
  }

  /**
   * Start Product Tour for Role
   */
  function startTour(role = 'admin', filterModule = null) {
    ensureTourDOM();
    const effectiveRole = role || 'admin';

    activeTourSteps = ALL_STEPS.filter(step => {
      const roleAllowed = true; // Single-user: All features accessible
      if (!roleAllowed) return false;
      if (filterModule) {
        return step.id.includes(filterModule) || step.view === filterModule;
      }
      return true;
    });

    if (activeTourSteps.length === 0) {
      activeTourSteps = ALL_STEPS;
    }

    currentStepIndex = 0;
    isTourRunning = true;
    overlayContainer.style.display = 'block';
    renderStep(currentStepIndex);
  }

  /**
   * Render Specific Step
   */
  function renderStep(index) {
    if (index < 0 || index >= activeTourSteps.length) {
      finishTour();
      return;
    }

    const step = activeTourSteps[index];

    // Handle mobile sidebar off-canvas visibility
    const sidebar = document.getElementById('app-sidebar');
    if (step.id === 'step-sidebar') {
      if (window.innerWidth <= 768 && sidebar) {
        sidebar.classList.add('mobile-open');
      }
    } else {
      if (window.innerWidth <= 768 && sidebar) {
        sidebar.classList.remove('mobile-open');
      }
    }

    // 1. Switch application view if needed
    if (step.view && typeof SkillSumApp !== 'undefined' && SkillSumApp.switchView) {
      SkillSumApp.switchView(step.view);
    }

    // 2. Allow DOM to render then position highlight
    setTimeout(() => {
      let targetEl = document.querySelector(step.target);
      if (!targetEl && step.fallbackTarget) {
        targetEl = document.querySelector(step.fallbackTarget);
      }

      if (targetEl && targetEl.offsetParent !== null) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        positionHighlight(targetEl);
        positionPopover(targetEl, step);
        renderPopoverContent(step, index);
      } else if (targetEl) {
        positionHighlight(targetEl);
        positionPopover(targetEl, step);
        renderPopoverContent(step, index);
      } else {
        // Target missing: graceful fallback center
        positionFallbackCenter(step);
        renderPopoverContent(step, index);
      }
    }, 200);
  }

  function positionHighlight(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function') {
      highlightBox.style.display = 'none';
      return;
    }
    const rect = el.getBoundingClientRect();
    const pad = 6;
    highlightBox.style.display = 'block';
    highlightBox.style.top = `${Math.max(0, rect.top - pad)}px`;
    highlightBox.style.left = `${Math.max(0, rect.left - pad)}px`;
    highlightBox.style.width = `${rect.width + pad * 2}px`;
    highlightBox.style.height = `${rect.height + pad * 2}px`;
  }

  function positionFallbackCenter(step) {
    highlightBox.style.display = 'none';
    popoverEl.style.top = '50%';
    popoverEl.style.left = '50%';
    popoverEl.style.transform = 'translate(-50%, -50%)';
  }

  function positionPopover(el, step) {
    const rect = el.getBoundingClientRect();
    const popoverWidth = Math.min(360, window.innerWidth - 32);
    const popoverHeight = 240;
    const pad = 12;

    let top = rect.bottom + pad;
    let left = rect.left;

    // Boundary check: Top placement or bottom overflow
    if (step.placement === 'top' || (top + popoverHeight > window.innerHeight && rect.top > popoverHeight + pad)) {
      top = rect.top - popoverHeight - pad;
    } else if (step.placement === 'right' && rect.right + popoverWidth + pad <= window.innerWidth) {
      top = Math.max(16, rect.top);
      left = rect.right + pad;
    }

    // Clamping strictly inside viewport bounds (320px to 1920px)
    left = Math.max(16, Math.min(window.innerWidth - popoverWidth - 16, left));
    top = Math.max(16, Math.min(window.innerHeight - popoverHeight - 16, top));

    popoverEl.style.transform = 'none';
    popoverEl.style.width = `${popoverWidth}px`;
    popoverEl.style.top = `${top}px`;
    popoverEl.style.left = `${left}px`;
  }

  function renderPopoverContent(step, index) {
    const total = activeTourSteps.length;
    const progressPercent = Math.round(((index + 1) / total) * 100);
    const isFirst = index === 0;
    const isLast = index === total - 1;

    popoverEl.innerHTML = `
      <div class="tour-popover-header">
        <span class="tour-step-badge"><i class="fas fa-compass"></i> Step ${index + 1} of ${total}</span>
        <button class="tour-close-btn" id="tour-btn-close" aria-label="Exit Tour">&times;</button>
      </div>
      <div class="tour-progress-bar-track">
        <div class="tour-progress-bar-fill" style="width: ${progressPercent}%;"></div>
      </div>
      <h3 class="tour-popover-title">${step.title}</h3>
      <p class="tour-popover-desc">${step.desc}</p>
      <div class="tour-popover-footer">
        <button class="tour-skip-link" id="tour-btn-skip">Skip Tour</button>
        <div class="tour-popover-nav">
          ${!isFirst ? `<button class="btn btn-sm btn-secondary" id="tour-btn-prev"><i class="fas fa-chevron-left"></i> Prev</button>` : ''}
          <button class="btn btn-sm btn-primary" id="tour-btn-next">
            ${isLast ? 'Finish <i class="fas fa-check"></i>' : 'Next <i class="fas fa-chevron-right"></i>'}
          </button>
        </div>
      </div>
    `;

    document.getElementById('tour-btn-close').addEventListener('click', exitTour);
    document.getElementById('tour-btn-skip').addEventListener('click', skipTour);
    if (!isFirst) {
      document.getElementById('tour-btn-prev').addEventListener('click', prevStep);
    }
    document.getElementById('tour-btn-next').addEventListener('click', () => {
      if (isLast) finishTour();
      else nextStep();
    });

    popoverEl.focus();
  }

  function nextStep() {
    currentStepIndex++;
    renderStep(currentStepIndex);
  }

  function prevStep() {
    currentStepIndex = Math.max(0, currentStepIndex - 1);
    renderStep(currentStepIndex);
  }

  function skipTour() {
    markTourSkipped(activeUser);
    exitTour();
    if (typeof SkillSumApp !== 'undefined' && SkillSumApp.showToast) {
      SkillSumApp.showToast('Tour skipped. You can restart it anytime from Settings or Help.', 'info');
    }
  }

  function finishTour() {
    markTourCompleted(activeUser);
    exitTour();
    if (typeof SkillSumApp !== 'undefined' && SkillSumApp.showToast) {
      SkillSumApp.showToast('Congratulations! You completed the SkillSum AMS tour.', 'success');
    }
  }

  function exitTour() {
    isTourRunning = false;
    const sidebar = document.getElementById('app-sidebar');
    if (sidebar) sidebar.classList.remove('mobile-open');
    if (overlayContainer) {
      overlayContainer.style.display = 'none';
    }
  }

  function restartTour(role = 'admin') {
    resetTourProgress(activeUser);
    startTour(role);
  }

  function replayModule(moduleName, role = 'admin') {
    startTour(role, moduleName);
  }

  return {
    checkFirstLogin,
    startTour,
    restartTour,
    replayModule,
    nextStep,
    prevStep,
    exitTour,
    skipTour,
    finishTour,
    resetTourProgress,
    isTourCompleted,
    isTourSkipped,
    getStepCount: () => activeTourSteps.length,
    getCurrentStep: () => currentStepIndex,
    isRunning: () => isTourRunning
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = SkillSumOnboarding;
}
