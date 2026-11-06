/**
 * SkillSum Innovations - Attendance Management System
 * Interactive Documentation, Search & User Guide Engine
 * Version: 2.1.0 (Phase 4 User Documentation)
 */

const SkillSumDocs = (function() {
  'use strict';

  let activeCategory = 'all';

  function init() {
    bindDocsEvents();
    initBackToTop();
  }

  function bindDocsEvents() {
    const searchInput = document.getElementById('docs-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', function(e) {
        searchDocs(e.target.value.trim());
      });
    }

    // Category button clicks
    const catButtons = document.querySelectorAll('.docs-cat-btn');
    catButtons.forEach(btn => {
      btn.addEventListener('click', function() {
        const cat = this.getAttribute('data-category');
        filterDocsCategory(cat);
      });
    });

    // FAQ Accordion click delegation
    const faqContainer = document.getElementById('docs-faq-container');
    if (faqContainer) {
      faqContainer.addEventListener('click', function(e) {
        const btn = e.target.closest('.faq-question-btn');
        if (btn) {
          const item = btn.closest('.faq-item');
          if (item) {
            item.classList.toggle('active');
          }
        }
      });
    }
  }

  function filterDocsCategory(cat) {
    activeCategory = cat || 'all';

    // Update active button state
    document.querySelectorAll('.docs-cat-btn').forEach(btn => {
      if (btn.getAttribute('data-category') === activeCategory) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Filter article cards
    const articles = document.querySelectorAll('.guide-article-card');
    articles.forEach(art => {
      const artCat = art.getAttribute('data-category') || '';
      if (activeCategory === 'all' || artCat.includes(activeCategory)) {
        art.style.display = 'block';
      } else {
        art.style.display = 'none';
      }
    });

    // Update TOC links
    document.querySelectorAll('.docs-toc-link').forEach(link => {
      const targetId = link.getAttribute('href');
      if (targetId && targetId.startsWith('#')) {
        const targetEl = document.querySelector(targetId);
        if (targetEl) {
          link.style.display = (targetEl.style.display === 'none') ? 'none' : 'block';
        }
      }
    });
  }

  function searchDocs(query) {
    const q = (query || '').toLowerCase();
    const articles = document.querySelectorAll('.guide-article-card');
    const faqItems = document.querySelectorAll('.faq-item');
    const counter = document.getElementById('docs-search-counter');

    if (!q) {
      filterDocsCategory(activeCategory);
      faqItems.forEach(item => item.style.display = '');
      if (counter) counter.textContent = '';
      return;
    }

    let matchCount = 0;

    // Search guide articles
    articles.forEach(art => {
      const text = art.textContent.toLowerCase();
      if (text.includes(q)) {
        art.style.display = 'block';
        matchCount++;
      } else {
        art.style.display = 'none';
      }
    });

    // Search FAQs
    faqItems.forEach(item => {
      const text = item.textContent.toLowerCase();
      if (text.includes(q)) {
        item.style.display = '';
        item.classList.add('active'); // auto expand on match
        matchCount++;
      } else {
        item.style.display = 'none';
        item.classList.remove('active');
      }
    });

    if (counter) {
      counter.textContent = `Found ${matchCount} matching result${matchCount === 1 ? '' : 's'}`;
    }
  }

  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) {
      // Ensure section is visible
      el.style.display = 'block';
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function openGuideTopic(topicId) {
    if (typeof SkillSumApp !== 'undefined') {
      SkillSumApp.switchView('how-to-use');
    }
    setTimeout(() => {
      filterDocsCategory('all');
      scrollToSection(topicId);
    }, 150);
  }

  function voteHelpful(btn, isHelpful) {
    const parent = btn.closest('.docs-feedback-card');
    if (!parent) return;

    const buttons = parent.querySelectorAll('.docs-vote-btn');
    buttons.forEach(b => b.classList.remove('voted'));
    btn.classList.add('voted');

    const title = parent.querySelector('.docs-feedback-title');
    if (title) {
      title.innerHTML = isHelpful 
        ? '<span style="color: var(--primary-600);"><i class="fas fa-check-circle"></i> Thank you for your feedback!</span>'
        : '<span style="color: var(--text-muted);"><i class="fas fa-info-circle"></i> Thank you! We will update this guide with more details.</span>';
    }
  }

  function initBackToTop() {
    const btt = document.getElementById('docs-back-to-top');
    if (!btt) return;

    window.addEventListener('scroll', () => {
      if (window.scrollY > 400) {
        btt.classList.add('visible');
      } else {
        btt.classList.remove('visible');
      }
    });

    btt.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  return {
    init,
    filterDocsCategory,
    searchDocs,
    scrollToSection,
    openGuideTopic,
    voteHelpful
  };
})();

// Initialize when DOM ready
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', SkillSumDocs.init);
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = SkillSumDocs;
}

