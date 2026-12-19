#!/usr/bin/env node
/**
 * Copies the web app from the repository root into www/, which is what
 * Capacitor bundles into the Android app. Keeps one source of truth for the UI.
 *
 * Usage: npm run sync:www   (or npm run android:sync to also run cap sync)
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'www');

const FILES = ['index.html', 'Login.html', 'Register.html', 'About.html', 'HowToUse.html', 'manifest.json'];
const DIRS = ['css', 'js', 'config', 'images'];

fs.mkdirSync(out, { recursive: true });

function copyFile(rel) {
  const from = path.join(root, rel);
  if (!fs.existsSync(from)) return;
  const to = path.join(out, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function copyDir(rel) {
  const from = path.join(root, rel);
  if (!fs.existsSync(from)) return;
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const child = path.join(rel, entry.name);
    if (entry.isDirectory()) copyDir(child);
    else copyFile(child);
  }
}

FILES.forEach(copyFile);
DIRS.forEach(copyDir);
console.log('[sync-www] Web app copied to www/. Next: npx cap sync android');
