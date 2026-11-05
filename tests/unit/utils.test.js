/**
 * SkillSum Attendance Management System — Unit Tests: Utils
 */

const assert = require('assert');
const SkillSumUtils = require('../../js/utils.js');

console.log('Running Unit Tests: SkillSumUtils...');

// 1. Test XSS entity escaping
const payload = '<script>alert("xss")</script><img src=x onerror=console.log(1)>';
const escaped = SkillSumUtils.escapeHTML(payload);
assert(!escaped.includes('<script>'), 'Failed to escape <script>');
assert(!escaped.includes('</script>'), 'Failed to escape </script>');
assert(escaped.includes('&lt;script&gt;'), 'Failed to convert < into &lt;');
assert(!escaped.includes('"'), 'Failed to escape double quotes');
assert(escaped.includes('&quot;'), 'Failed to convert double quote into &quot;');
console.log('  [PASS] escapeHTML prevents injection attacks');

// 2. Test CSV escaping
const normalText = 'Normal Student';
const commaText = 'Student, John';
const quoteText = 'Student "Star"';
assert.strictEqual(SkillSumUtils.escapeCSV(normalText), 'Normal Student');
assert.strictEqual(SkillSumUtils.escapeCSV(commaText), '"Student, John"');
assert.strictEqual(SkillSumUtils.escapeCSV(quoteText), '"Student ""Star"""');
console.log('  [PASS] escapeCSV complies with RFC 4180');

// 3. Test Percentage calculation
assert.strictEqual(SkillSumUtils.calcPercentage(10, 0, 0, 0, 10), 100);
assert.strictEqual(SkillSumUtils.calcPercentage(5, 0, 0, 0, 10), 50);
assert.strictEqual(SkillSumUtils.calcPercentage(0, 0, 0, 0, 0), 0);
console.log('  [PASS] calcPercentage weighted calculation');

// 4. Test Date formatting
const formatted = SkillSumUtils.formatDate('2026-11-05T09:00:00Z');
assert.strictEqual(formatted, '2026-11-05');
console.log('  [PASS] formatDate produces YYYY-MM-DD');

console.log('All Unit Tests Passed Successfully!\n');

