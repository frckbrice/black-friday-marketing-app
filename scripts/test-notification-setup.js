#!/usr/bin/env node

/**
 * Notification Setup Test Script
 * Tests the current notification system configuration
 */

const fs = require('fs');
const path = require('path');

console.log('🔔 BlackFriday Notification System Test\n');

// Check if we're in the right directory
const packageJsonPath = path.join(process.cwd(), 'package.json');
if (!fs.existsSync(packageJsonPath)) {
  console.error('❌ Not in project root directory');
  process.exit(1);
}

console.log('✅ In project root directory');

// Check Firebase config file
const firebaseConfigPath = path.join(
  process.cwd(),
  'src/lib/firebase/config.ts'
);
if (fs.existsSync(firebaseConfigPath)) {
  console.log('✅ Firebase config file exists');

  const configContent = fs.readFileSync(firebaseConfigPath, 'utf8');

  // Check if messaging is enabled
  if (
    configContent.includes('getMessaging') &&
    configContent.includes('isSupported')
  ) {
    console.log('✅ Firebase Messaging is enabled in config');
  } else {
    console.log('❌ Firebase Messaging not properly enabled');
  }

  // Check if service worker communication is set up
  if (
    configContent.includes('FIREBASE_CONFIG') &&
    configContent.includes('postMessage')
  ) {
    console.log('✅ Service worker communication is configured');
  } else {
    console.log('❌ Service worker communication not configured');
  }
} else {
  console.log('❌ Firebase config file not found');
}

// Check service worker
const swPath = path.join(process.cwd(), 'public', 'firebase-messaging-sw.js');
if (fs.existsSync(swPath)) {
  console.log('✅ Service worker exists');

  const swContent = fs.readFileSync(swPath, 'utf8');
  if (swContent.includes('onBackgroundMessage')) {
    console.log('✅ Service worker has background message handler');
  } else {
    console.log('❌ Service worker missing background message handler');
  }

  if (swContent.includes('notificationclick')) {
    console.log('✅ Service worker has notification click handler');
  } else {
    console.log('❌ Service worker missing notification click handler');
  }
} else {
  console.log('❌ Service worker not found');
}

// Check API routes
const apiRoutes = [
  'src/app/api/notifications/send-fcm/route.ts',
  'src/app/api/admin/send-notification/route.ts',
];

console.log('\n📡 Checking API Routes:');
apiRoutes.forEach(route => {
  const routePath = path.join(process.cwd(), route);
  if (fs.existsSync(routePath)) {
    console.log(`✅ ${route}: Exists`);
  } else {
    console.log(`❌ ${route}: Missing`);
  }
});

// Check components
const components = [
  'src/components/ui/NotificationPermission.tsx',
  'src/components/ui/NotificationTest.tsx',
  'src/components/ui/NotificationDiagnostics.tsx',
  'src/hooks/useFCM.ts',
  'src/lib/services/notificationService.ts',
];

console.log('\n🧩 Checking Components:');
components.forEach(component => {
  const componentPath = path.join(process.cwd(), component);
  if (fs.existsSync(componentPath)) {
    console.log(`✅ ${component}: Exists`);
  } else {
    console.log(`❌ ${component}: Missing`);
  }
});

// Check if NotificationPermission is in layout
const layoutPath = path.join(process.cwd(), 'src/app/[locale]/layout.tsx');
if (fs.existsSync(layoutPath)) {
  const layoutContent = fs.readFileSync(layoutPath, 'utf8');
  if (layoutContent.includes('NotificationPermission')) {
    console.log('✅ NotificationPermission is in layout');
  } else {
    console.log('❌ NotificationPermission not in layout');
  }
} else {
  console.log('❌ Layout file not found');
}

// Check translations
const enMessagesPath = path.join(process.cwd(), 'src/lib/messages/en.json');
if (fs.existsSync(enMessagesPath)) {
  const messagesContent = fs.readFileSync(enMessagesPath, 'utf8');
  if (messagesContent.includes('"notifications"')) {
    console.log('✅ Notification translations exist');
  } else {
    console.log('❌ Notification translations missing');
  }
} else {
  console.log('❌ English messages file not found');
}

console.log('\n🔧 What You Need to Do:');
console.log('1. Set up your environment variables in .env.local:');
console.log('   - NEXT_PUBLIC_FIREBASE_API_KEY');
console.log('   - NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN');
console.log('   - NEXT_PUBLIC_FIREBASE_PROJECT_ID');
console.log('   - NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET');
console.log('   - NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID');
console.log('   - NEXT_PUBLIC_FIREBASE_APP_ID');
console.log('   - NEXT_PUBLIC_FIREBASE_VAPID_KEY');
console.log('   - FIREBASE_PROJECT_ID');
console.log('   - FIREBASE_CLIENT_EMAIL');
console.log('   - FIREBASE_PRIVATE_KEY');

console.log('\n2. Start your development server:');
console.log('   yarn dev');

console.log('\n3. Open your browser and check the console for:');
console.log('   - "Firebase Messaging initialized"');
console.log('   - "FCM Token obtained: [token]"');

console.log('\n4. Test notifications using the NotificationTest component');

console.log('\n📚 For detailed setup instructions, see:');
console.log('   docs/NOTIFICATION_CREDENTIALS_CHECKLIST.md');

console.log('\n✨ Notification system test complete!');
