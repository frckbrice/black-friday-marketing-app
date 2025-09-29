#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔄 Syncing Firebase service worker to locale directories...');

const source = path.join(__dirname, '../public/firebase-messaging-sw.js');
const targets = [
  path.join(__dirname, '../public/en/firebase-messaging-sw.js'),
  path.join(__dirname, '../public/fr/firebase-messaging-sw.js'),
];

// Check if source file exists
if (!fs.existsSync(source)) {
  console.error('❌ Source file not found:', source);
  process.exit(1);
}

// Ensure target directories exist
targets.forEach(target => {
  const dir = path.dirname(target);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log('📁 Created directory:', dir);
  }
});

// Copy source to targets
let syncCount = 0;
targets.forEach(target => {
  try {
    fs.copyFileSync(source, target);
    console.log(
      `✅ Synced firebase-messaging-sw.js → ${path.relative(process.cwd(), target)}`
    );
    syncCount++;
  } catch (error) {
    console.error(`❌ Failed to sync to ${target}:`, error.message);
  }
});

if (syncCount === targets.length) {
  console.log(
    `🎉 Successfully synced Firebase service worker to ${syncCount} locale directories!`
  );
} else {
  console.error(
    `⚠️ Only ${syncCount}/${targets.length} files synced successfully`
  );
  process.exit(1);
}

// Optional: Show file stats for verification
const stats = fs.statSync(source);
console.log(
  `📊 Service worker size: ${Math.round(stats.size / 1024)}KB, modified: ${stats.mtime.toISOString()}`
);
