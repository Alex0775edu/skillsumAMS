/**
 * SkillSum Innovations - Attendance Management System
 * Notification System (Toasts & Off-canvas Notification Center)
 */

const SkillSumNotifications = (function() {
  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'fa-check-circle';
    if (type === 'error') icon = 'fa-exclamation-circle';
    else if (type === 'warning') icon = 'fa-exclamation-triangle';

    const safeMessage = typeof SkillSumUtils !== 'undefined' ? SkillSumUtils.escapeHTML(message) : message;

    toast.innerHTML = `
      <div class="toast-content">
        <i class="fas ${icon}" style="font-size: 1.1rem;"></i>
        <span>${safeMessage}</span>
      </div>
      <button onclick="this.parentElement.remove()" style="background: transparent; border: none; cursor: pointer; color: var(--text-light);"><i class="fas fa-times"></i></button>
    `;

    container.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  function toggleNotificationDrawer() {
    const drawer = document.getElementById('notification-drawer');
    if (drawer) {
      drawer.classList.toggle('active');
    }
  }

  return {
    showToast,
    toggleNotificationDrawer
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = SkillSumNotifications;
}

