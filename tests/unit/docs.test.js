/**
 * SkillSum Attendance Management System — Phase 4 Documentation & User Guide Unit Tests
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('Running Unit Tests: Phase 4 Documentation & User Guide...');

// 1. Verify existence and integrity of markdown documentation
const docFiles = [
  'docs/ABOUT_SKILLSUM.md',
  'docs/USER_GUIDE.md',
  'docs/FAQ.md'
];

docFiles.forEach(file => {
  assert(fs.existsSync(file), `Documentation file missing: ${file}`);
  const content = fs.readFileSync(file, 'utf8');
  assert(content.length > 500, `Documentation file is too brief: ${file}`);
  assert(content.includes('SkillSum Innovations'), `Missing company branding in: ${file}`);
  assert(content.includes('https://skillsum.in'), `Missing official website URL in: ${file}`);
});
console.log('  [PASS] All 3 markdown documentation files verified');

// 2. Verify FAQ document contains at least 15 comprehensive questions
const faqContent = fs.readFileSync('docs/FAQ.md', 'utf8');
const questionMatches = faqContent.match(/### Q\d+:/g) || [];
assert(questionMatches.length >= 15, `Expected at least 15 FAQs, found ${questionMatches.length}`);
console.log(`  [PASS] FAQ document contains ${questionMatches.length} questions (>=15 required)`);

// 3. Verify HTML files exist and contain proper title, meta, and viewport
const htmlFiles = ['About.html', 'HowToUse.html', 'index.html'];
htmlFiles.forEach(h => {
  assert(fs.existsSync(h), `HTML file missing: ${h}`);
  const content = fs.readFileSync(h, 'utf8');
  assert(content.includes('<meta name="viewport"'), `Missing viewport meta in: ${h}`);
  assert(content.includes('SkillSum Innovations') || content.includes('SkillSum Attendance'), `Missing SkillSum title/branding in: ${h}`);
  assert(!content.toLowerCase().includes('aaditech'), `Forbidden legacy branding 'aaditech' found in: ${h}`);
});
console.log('  [PASS] HTML pages (About.html, HowToUse.html, index.html) validated with zero legacy branding');

// 4. Verify Interactive Documentation Script (js/docs.js)
const SkillSumDocs = require('../../js/docs.js');
assert(typeof SkillSumDocs.filterDocsCategory === 'function', 'SkillSumDocs.filterDocsCategory missing');
assert(typeof SkillSumDocs.searchDocs === 'function', 'SkillSumDocs.searchDocs missing');
assert(typeof SkillSumDocs.openGuideTopic === 'function', 'SkillSumDocs.openGuideTopic missing');
assert(typeof SkillSumDocs.voteHelpful === 'function', 'SkillSumDocs.voteHelpful missing');
console.log('  [PASS] SkillSumDocs module interface verified');

// 5. Verify index.html contains integrated view-about and view-how-to-use
const indexHtml = fs.readFileSync('index.html', 'utf8');
assert(indexHtml.includes('id="view-about"'), 'index.html missing integrated view-about section');
assert(indexHtml.includes('id="view-how-to-use"'), 'index.html missing integrated view-how-to-use section');
assert(indexHtml.includes('data-view="about"'), 'index.html missing sidebar navigation for about');
assert(indexHtml.includes('data-view="how-to-use"'), 'index.html missing sidebar navigation for how-to-use');
console.log('  [PASS] index.html full navigation and dual-view integration verified');

console.log('All Documentation Unit Tests Passed Successfully!\n');

