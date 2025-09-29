# Firebase Notification Credentials Checklist

## Required Environment Variables for Push Notifications

### 1. Client-Side Variables (NEXT*PUBLIC*\*)

These are exposed to the browser and are required for FCM to work:

```bash
# Firebase Project Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyB...                    # ✅ Required
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com  # ✅ Required
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id           # ✅ Required
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com  # ✅ Required
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789         # ✅ Required
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abc123        # ✅ Required

# Firebase Cloud Messaging (FCM)
NEXT_PUBLIC_FIREBASE_VAPID_KEY=BN...                       # ✅ Required for web push
```

### 2. Server-Side Variables (No NEXT*PUBLIC* prefix)

These are used by the server for sending notifications:

```bash
# Firebase Admin SDK
FIREBASE_PROJECT_ID=your-project-id                        # ✅ Required
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com  # ✅ Required
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----"  # ✅ Required
```

## How to Get These Credentials

### 1. Firebase Console Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Go to **Project Settings** (gear icon)
4. Go to **General** tab
5. Scroll down to **Your apps** section
6. If you don't have a web app, click **Add app** → **Web** (</>) icon
7. Register your app with a nickname
8. Copy the config values

### 2. Get VAPID Key

1. In Firebase Console, go to **Project Settings**
2. Go to **Cloud Messaging** tab
3. Scroll down to **Web configuration**
4. Under **Web Push certificates**, click **Generate key pair**
5. Copy the generated VAPID key

### 3. Get Service Account Key

1. In Firebase Console, go to **Project Settings**
2. Go to **Service accounts** tab
3. Click **Generate new private key**
4. Download the JSON file
5. Extract the values:
   - `project_id` → `FIREBASE_PROJECT_ID`
   - `client_email` → `FIREBASE_CLIENT_EMAIL`
   - `private_key` → `FIREBASE_PRIVATE_KEY`

## Verification Steps

### 1. Check Environment Variables

Run this in your terminal:

```bash
node -e "
console.log('=== Firebase Environment Check ===');
console.log('API Key:', process.env.NEXT_PUBLIC_FIREBASE_API_KEY ? '✅ Set' : '❌ Missing');
console.log('Project ID:', process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ? '✅ Set' : '❌ Missing');
console.log('VAPID Key:', process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ? '✅ Set' : '❌ Missing');
console.log('Messaging Sender ID:', process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ? '✅ Set' : '❌ Missing');
console.log('App ID:', process.env.NEXT_PUBLIC_FIREBASE_APP_ID ? '✅ Set' : '❌ Missing');
console.log('Server Project ID:', process.env.FIREBASE_PROJECT_ID ? '✅ Set' : '❌ Missing');
console.log('Client Email:', process.env.FIREBASE_CLIENT_EMAIL ? '✅ Set' : '❌ Missing');
console.log('Private Key:', process.env.FIREBASE_PRIVATE_KEY ? '✅ Set' : '❌ Missing');
"
```

### 2. Test in Browser

1. Open your app in browser
2. Open Developer Tools → Console
3. Look for these messages:
   - ✅ "Firebase Messaging initialized"
   - ✅ "Firebase config sent to service worker"
   - ✅ "FCM Token obtained: [token]"

### 3. Test Notification Permission

1. Look for notification permission prompt
2. Grant permission
3. Check if FCM token is generated
4. Test sending a notification

## Common Issues & Solutions

### Issue: "Firebase Messaging not supported in this browser"

**Solution:** Use a modern browser (Chrome, Firefox, Safari, Edge)

### Issue: "VAPID key not set"

**Solution:** Generate VAPID key in Firebase Console and add to environment

### Issue: "Service worker not registered"

**Solution:** Ensure `firebase-messaging-sw.js` is in the `public` folder

### Issue: "FCM token not generated"

**Solution:** Check that all client-side environment variables are set correctly

### Issue: "Notification permission denied"

**Solution:** User needs to manually enable notifications in browser settings

### Issue: "Firebase admin initialization error"

**Solution:** Check server-side environment variables (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)

## Testing Your Setup

### 1. Use the NotificationDiagnostics Component

Add this to any page to test your setup:

```tsx
import { NotificationDiagnostics } from '@/components/ui/NotificationDiagnostics';

// In your component
<NotificationDiagnostics />;
```

### 2. Use the NotificationTest Component

Add this to test actual notifications:

```tsx
import { NotificationTest } from '@/components/ui/NotificationTest';

// In your component
<NotificationTest />;
```

### 3. Manual API Test

Test the FCM API directly:

```bash
curl -X POST http://localhost:3000/api/notifications/send-fcm \
  -H "Content-Type: application/json" \
  -d '{
    "token": "your-fcm-token",
    "notification": {
      "title": "Test Notification",
      "message": "This is a test"
    }
  }'
```

## Production Deployment

### Vercel

1. Add all environment variables in Vercel dashboard
2. Ensure `FIREBASE_PRIVATE_KEY` is properly escaped
3. Redeploy your application

### Other Platforms

1. Set all environment variables
2. Ensure service worker is accessible at `/firebase-messaging-sw.js`
3. Test notifications in production

## Security Notes

- Never commit `.env.local` or `.env` files to version control
- Use environment variables for all sensitive data
- The VAPID key is safe to expose to the client
- Keep Firebase Admin SDK credentials secure on the server

---

**Last Updated:** 2025-01-27
**Status:** ✅ Active
