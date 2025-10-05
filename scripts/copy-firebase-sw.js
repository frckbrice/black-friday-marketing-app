#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

console.log('📋 Copying Firebase service worker to locale directories...');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sourceFile = path.join(__dirname, '../public/firebase-messaging-sw.js');
const targetFiles = [
  path.join(__dirname, '../public/en/firebase-messaging-sw.js'),
  path.join(__dirname, '../public/fr/firebase-messaging-sw.js'),
];

// Check if source exists
if (!fs.existsSync(sourceFile)) {
  console.error('❌ Source file not found:', sourceFile);
  process.exit(1);
}

// Create target directories if they don't exist
targetFiles.forEach(target => {
  const dir = path.dirname(target);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log('📁 Created directory:', dir);
  }
});

// Copy the file
const sourceContent = fs.readFileSync(sourceFile, 'utf8');

targetFiles.forEach(target => {
  try {
    fs.writeFileSync(target, sourceContent);
    console.log('✅ Copied to:', target);
  } catch (error) {
    console.error('❌ Failed to copy to:', target, error.message);
    process.exit(1);
  }
});

console.log(
  '🎉 Firebase service worker copied successfully to all locale directories!'
);
