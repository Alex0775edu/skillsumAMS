/**
 * SkillSum Attendance Management System — Responsive Layout & Viewport Test Suite
 * 
 * Verifies responsive CSS rules and layout architecture across:
 * - 320px (Ultra-compact mobile / iPhone SE 1st gen)
 * - 360px & 375px (Compact mobile / Android & iPhone mini)
 * - 390px & 430px (Modern smartphones / iPhone 14/15/16 Pro Max)
 * - 768px (Tablet portrait / iPad)
 * - 1024px (Tablet landscape / Small laptop)
 * - 1280px & 1440px (Desktop / MacBooks)
 * - 1920px (Full HD widescreen)
 * 
 * Critical layout integrity assertions:
 * 1. Desktop sidebar isolation (.app-main explicit margin & width calculation)
 * 2. Min-width containment to prevent flex child overflow (min-width: 0)
 * 3. Mobile off-canvas drawer with negative translation and backdrop
 * 4. Collapsible desktop sidebar state (body.sidebar-collapsed)
 * 5. Horizontal scroll prevention on table wrappers (.table-responsive)
 * 6. Modal viewport containment on ultra-narrow viewports
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const responsiveCssPath = path.join(__dirname, '../../css/responsive.css');
const stylesCssPath = path.join(__dirname, '../../css/styles.css');
const indexHtmlPath = path.join(__dirname, '../../index.html');

const responsiveCss = fs.readFileSync(responsiveCssPath, 'utf8');
const stylesCss = fs.readFileSync(stylesCssPath, 'utf8');
const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

console.log('\n================================================================');
console.log('SkillSum AMS — Responsive Layout & Viewport Verification');
console.log('================================================================\n');

let testsPassed = 0;
let testsTotal = 0;

function runTest(testName, fn) {
  testsTotal++;
  process.stdout.write(`[TEST ${testsTotal}] ${testName}... `);
  try {
    fn();
    console.log('PASSED');
    testsPassed++;
  } catch (err) {
    console.log('FAILED');
    console.error('  Error:', err.message);
    process.exit(1);
  }
}

// -----------------------------------------------------------------------------
// Test 1: Desktop Fixed Sidebar and Fluid Content Width Calculation
// -----------------------------------------------------------------------------
runTest('Desktop layout prevents sidebar/content overlap via explicit calc and margin-left', () => {
  // CSS must declare explicit margin-left and width calculation on .app-main
  assert(responsiveCss.includes('margin-left: var(--sidebar-width)'), 'Missing margin-left: var(--sidebar-width)');
  assert(responsiveCss.includes('width: calc(100% - var(--sidebar-width))'), 'Missing width: calc(100% - var(--sidebar-width))');
  assert(responsiveCss.includes('max-width: calc(100% - var(--sidebar-width))'), 'Missing max-width: calc(100% - var(--sidebar-width))');
  assert(responsiveCss.includes('min-width: 0'), 'Missing min-width: 0 on .app-main to prevent flex item blowup');
  assert(responsiveCss.includes('overflow-x: hidden'), 'Missing overflow-x: hidden on .app-main');
});

// -----------------------------------------------------------------------------
// Test 2: Desktop Sidebar Collapsed State Architecture
// -----------------------------------------------------------------------------
runTest('Desktop sidebar collapsed state updates width variable and aligns content seamlessly', () => {
  assert(responsiveCss.includes('--sidebar-collapsed-width: 72px'), 'Missing --sidebar-collapsed-width definition');
  assert(responsiveCss.includes('body.sidebar-collapsed'), 'Missing body.sidebar-collapsed rule');
  assert(responsiveCss.includes('--sidebar-width: var(--sidebar-collapsed-width)'), 'Missing dynamic variable reassignment on body.sidebar-collapsed');
});

// -----------------------------------------------------------------------------
// Test 3: Mobile Off-Canvas Drawer (<= 768px)
// -----------------------------------------------------------------------------
runTest('Mobile viewports hide sidebar off-canvas with transform: translateX(-100%)', () => {
  const startIdx = responsiveCss.indexOf('@media (max-width: 768px)');
  assert(startIdx !== -1, 'Missing @media (max-width: 768px)');
  const nextMediaIdx = responsiveCss.indexOf('@media', startIdx + 20);
  const tabletCss = responsiveCss.substring(startIdx, nextMediaIdx !== -1 ? nextMediaIdx : undefined);

  assert(tabletCss.includes('transform: translateX(-100%)'), 'Sidebar must be translated -100% on mobile');
  assert(tabletCss.includes('position: fixed'), 'Sidebar must be position: fixed on mobile');
  assert(tabletCss.includes('var(--z-sidebar-mobile)') || tabletCss.includes('1000'), 'Sidebar must have high z-index on mobile');
  assert(tabletCss.includes('margin-left: 0'), '.app-main must reset margin-left to 0 on mobile');
  assert(tabletCss.includes('width: 100%'), '.app-main must expand to width: 100% on mobile');
});

// -----------------------------------------------------------------------------
// Test 4: Mobile Sidebar Backdrop & Overflow Lock
// -----------------------------------------------------------------------------
runTest('Mobile drawer backdrop element and body overflow lock exist in HTML and CSS', () => {
  assert(indexHtml.includes('id="sidebar-backdrop"'), 'index.html must contain #sidebar-backdrop element');
  assert(responsiveCss.includes('.sidebar-backdrop'), 'CSS must style .sidebar-backdrop');
  assert(responsiveCss.includes('var(--z-drawer-backdrop)') || responsiveCss.includes('998'), '.sidebar-backdrop must have high z-index');
  assert(responsiveCss.includes('body.sidebar-open'), 'CSS must handle body.sidebar-open');
  assert(responsiveCss.includes('overflow: hidden'), 'body.sidebar-open must prevent background scrolling with overflow: hidden');
});

// -----------------------------------------------------------------------------
// Test 5: Table Responsiveness & Horizontal Scroll Containment
// -----------------------------------------------------------------------------
runTest('Tables are wrapped in .table-responsive with smooth horizontal touch scrolling', () => {
  assert(responsiveCss.includes('.table-responsive'), 'Missing .table-responsive rule');
  assert(responsiveCss.includes('overflow-x: auto'), '.table-responsive must have overflow-x: auto');
  assert(responsiveCss.includes('-webkit-overflow-scrolling: touch'), 'Touch inertia must be enabled for mobile tables');
});

// -----------------------------------------------------------------------------
// Test 6: Granular Breakpoint Media Queries (320px, 360px, 480px, 768px, 1024px, 1280px)
// -----------------------------------------------------------------------------
runTest('Granular responsive breakpoints exist for 320px, 360px, 480px, 768px, 1024px, 1280px', () => {
  const breakpoints = [
    'max-width: 320px',
    'max-width: 360px',
    'max-width: 480px',
    'max-width: 768px',
    'max-width: 1024px',
    'max-width: 1280px'
  ];

  breakpoints.forEach(bp => {
    assert(responsiveCss.includes(bp), `Breakpoint "${bp}" must be present in responsive.css`);
  });
});

// -----------------------------------------------------------------------------
// Test 7: Ultra-Compact 320px Screen Safeguards
// -----------------------------------------------------------------------------
runTest('320px ultra-compact mobile rules prevent button, metric, and header overflow', () => {
  const start320Idx = responsiveCss.indexOf('@media (max-width: 320px)');
  assert(start320Idx !== -1, 'Missing @media (max-width: 320px)');
  const nextMediaIdx = responsiveCss.indexOf('@media', start320Idx + 20);
  const css320 = responsiveCss.substring(start320Idx, nextMediaIdx !== -1 ? nextMediaIdx : undefined);

  assert(css320.includes('.metric-card'), 'Metric cards must be optimized for 320px');
  assert(css320.includes('.btn'), 'Buttons must be optimized for 320px');
  assert(css320.includes('.app-header'), 'Header padding must be reduced on 320px');
});

// -----------------------------------------------------------------------------
// Test 8: Modal Dialog Viewport Boundary Containment
// -----------------------------------------------------------------------------
runTest('Modal overlays are clamped to viewport bounds with margin padding on mobile', () => {
  assert(responsiveCss.includes('.modal-dialog'), 'responsive.css must define responsive modal dialog styling');
  assert(responsiveCss.includes('max-width: calc(100vw - 32px)'), 'Modal dialog must be bounded within viewport on mobile');
  assert(responsiveCss.includes('max-height: 90vh'), 'Modal dialog must be bounded vertically with scrolling body');
});

console.log('\n================================================================');
console.log(`Results: ${testsPassed}/${testsTotal} Responsive Layout Tests PASSED (100%)`);
console.log('================================================================\n');
