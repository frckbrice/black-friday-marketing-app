#!/usr/bin/env node

/**
 * Notification System Test Script
 *
 * This script tests the notification system setup and provides
 * guidance on what needs to be configured.
 */

const fs = require('fs');
const path = require('path');

console.log('🔔 BlackFriday Notification System Test\n');

// Check environment variables
console.log('📋 Checking Environment Variables:');
const requiredEnvVars = [
  'NEXT_PUBLIC_FIREBASE_API_KEY',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
  'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  'NEXT_PUBLIC_FIREBASE_APP_ID',
  'NEXT_PUBLIC_FIREBASE_VAPID_KEY',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
];

let missingVars = [];
let configuredVars = [];

requiredEnvVars.forEach(varName => {
  if (process.env[varName]) {
    configuredVars.push(varName);
    console.log(`  ✅ ${varName}: Set`);
  } else {
    missingVars.push(varName);
    console.log(`  ❌ ${varName}: Missing`);
  }
});

console.log(
  `\n📊 Summary: ${configuredVars.length}/${requiredEnvVars.length} variables configured`
);

if (missingVars.length > 0) {
  console.log('\n⚠️  Missing Environment Variables:');
  missingVars.forEach(varName => {
    console.log(`  - ${varName}`);
  });

  console.log('\n📝 To fix this:');
  console.log('1. Create a .env.local file in your project root');
  console.log('2. Add the missing variables with their values');
  console.log('3. Restart your development server');
  console.log(
    '\n📖 See docs/setup/NOTIFICATION_SETUP.md for detailed instructions'
  );
} else {
  console.log('\n✅ All required environment variables are configured!');
}

// Check Firebase service worker
console.log('\n🔧 Checking Firebase Service Worker:');
const swPath = path.join(process.cwd(), 'public', 'firebase-messaging-sw.js');
if (fs.existsSync(swPath)) {
  console.log('  ✅ firebase-messaging-sw.js exists');

  const swContent = fs.readFileSync(swPath, 'utf8');
  if (swContent.includes('firebase.initializeApp')) {
    console.log('  ✅ Service worker has Firebase initialization');
  } else {
    console.log('  ❌ Service worker missing Firebase initialization');
  }
} else {
  console.log('  ❌ firebase-messaging-sw.js not found');
}

// Check API routes
console.log('\n🛠️  Checking API Routes:');
const apiRoutes = [
  'src/app/api/notifications/send-fcm/route.ts',
  'src/app/api/admin/send-notification/route.ts',
];

apiRoutes.forEach(route => {
  const routePath = path.join(process.cwd(), route);
  if (fs.existsSync(routePath)) {
    console.log(`  ✅ ${route}: Exists`);
  } else {
    console.log(`  ❌ ${route}: Missing`);
  }
});

// Check components
console.log('\n🧩 Checking Components:');
const components = [
  'src/components/ui/NotificationPermission.tsx',
  'src/hooks/useFCM.ts',
  'src/lib/services/notificationService.ts',
];

components.forEach(component => {
  const componentPath = path.join(process.cwd(), component);
  if (fs.existsSync(componentPath)) {
    console.log(`  ✅ ${component}: Exists`);
  } else {
    console.log(`  ❌ ${component}: Missing`);
  }
});

// Test instructions
console.log('\n🧪 Testing Instructions:');
console.log('1. Start your development server: yarn dev');
console.log('2. Open your browser and navigate to your app');
console.log('3. Look for the notification permission prompt');
console.log('4. Grant notification permissions when prompted');
console.log('5. Check browser console for FCM token');
console.log('6. Test notifications using the NotificationTest component');

console.log('\n🔍 Debugging Tips:');
console.log('- Check browser console for FCM initialization errors');
console.log('- Verify VAPID key is correctly set in environment');
console.log('- Ensure Firebase project has Cloud Messaging enabled');
console.log('- Check that service worker is properly registered');

console.log('\n📚 Documentation:');
console.log('- Setup Guide: docs/setup/NOTIFICATION_SETUP.md');
console.log('- Firebase Console: https://console.firebase.google.com/');
console.log(
  '- FCM Documentation: https://firebase.google.com/docs/cloud-messaging'
);

console.log('\n✨ Notification system test complete!');
