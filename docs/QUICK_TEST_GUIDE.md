# Quick Test Guide - Payment System Fixes

## What Was Fixed?

The main issue was **Firebase Client SDK being used in server-side API routes**, causing:

- ❌ "Could not reach Cloud Firestore backend" errors
- ❌ "Client is offline" errors
- ❌ Payment status checks failing

**Solution:** Migrated all payment API routes to use **Firebase Admin SDK**.

---

## Quick Validation (5 minutes)

### 1. Start the Development Server

```bash
yarn dev
# or
npm run dev
```

Wait for: `✓ Ready on http://localhost:3000`

---

### 2. Open Browser DevTools

1. Open Chrome/Firefox DevTools (F12)
2. Go to **Console** tab
3. Keep it open to watch for errors

---

### 3. Test Payment Initiation

1. Navigate to: `http://localhost:3000/en/games`
2. Click on any game
3. Click "Buy Ticket" or "Pay Now"
4. Fill in payment details:
   - Phone: `237677123456` (example MTN number)
   - Select: MTN Mobile Money
5. Click "Initiate Payment"

---

### 4. Watch for These Checks

#### ✅ Should See (Good):

```
✓ Payment modal opens
✓ Loading indicator shows
✓ No red errors in console
✓ Status polling starts
✓ Modal shows "Checking payment status..."
```

#### ❌ Should NOT See (Bad - means not fixed):

```
❌ "Could not reach Cloud Firestore backend"
❌ "Client is offline"
❌ "Failed to get document because the client is offline"
❌ Firebase offline warnings
```

---

### 5. Check Network Tab

1. Go to **Network** tab in DevTools
2. Filter: `Fetch/XHR`
3. You should see:
   - `POST /api/payment/initiate` → Status: `200 OK`
   - `GET /api/payment/status/[id]` → Status: `200 OK` (repeating every 10s)

#### Expected Response from `/api/payment/initiate`:

```json
{
  "success": true,
  "transactionId": "abc123...",
  "nokashTransactionId": "NK_...",
  "status": "PENDING"
}
```

#### Expected Response from `/api/payment/status/[id]`:

```json
{
  "success": true,
  "transactionId": "abc123...",
  "status": "PENDING",
  "processingTime": 125
}
```

---

## What to Look For

### ✅ SUCCESS Indicators

1. **No Firebase offline errors** in console
2. **API calls return 200 status codes**
3. **Payment status updates** without errors
4. **Console shows clean logs** (no red errors)
5. **Processing time < 1000ms** in responses

### ❌ FAILURE Indicators

1. **Red errors** in console mentioning "offline" or "Firestore"
2. **API calls return 500 errors**
3. **Status checks timeout** or hang
4. **Long processing times** (>5000ms)

---

## Testing Different Scenarios

### Scenario 1: Valid Phone Number

```
Phone: 237677123456 (MTN)
Expected: Payment initiates successfully
```

### Scenario 2: Invalid Phone Number

```
Phone: 123456789 (invalid format)
Expected: Error message "Invalid phone number format"
Status: 400 Bad Request
```

### Scenario 3: Missing Payment Method

```
Phone: 237677123456
Method: (none selected)
Expected: Error message "Payment method required"
Status: 400 Bad Request
```

---

## Server-Side Verification

### Check API Route Logs

In your terminal where `yarn dev` is running, look for:

#### ✅ Good Logs:

```
Payment initiated: { transactionId: 'abc123', amount: 5000, userId: 'user123' }
Checking NOKASH status: { transactionId: 'abc123', nokashTransactionId: 'NK_...' }
NOKASH Status Response: { status: 'REQUEST_OK', hasData: true }
```

#### ❌ Bad Logs (Should not appear):

```
❌ Error: Failed to get document because the client is offline
❌ FirebaseError: Could not reach Cloud Firestore backend
❌ TypeError: paymentPollingService.startPolling is not a function
```

---

## Environment Variables Check

Ensure these are set in your `.env.local`:

```bash
# Firebase Admin SDK (Required for server-side)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-service-account@...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."

# NOKASH API (Required for payments)
NOKASH_INTEGRATOR_KEY_TEST=your-test-key
NOKASH_APPLICATION_KEY_TEST=your-test-app-key

# Client-side Firebase (Required for auth)
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
```

---

## Quick Fixes If Issues Persist

### Issue 1: Still seeing offline errors

```bash
# Clear Next.js cache
rm -rf .next
yarn build
yarn dev
```

### Issue 2: Firebase Admin not working

```bash
# Verify credentials file exists and is valid JSON
cat firebase-service-account.json | jq .
```

### Issue 3: NOKASH API errors

```bash
# Check environment variables are loaded
node -e "console.log(process.env.NOKASH_INTEGRATOR_KEY_TEST ? 'SET' : 'MISSING')"
```

---

## Full Payment Flow Test (Optional - Requires Test Credentials)

If you have NOKASH test credentials:

1. **Initiate payment** with test phone number
2. **Complete payment** on test device (if applicable)
3. **Verify webhook** receives callback
4. **Check ticket** is generated
5. **Verify email** is sent

---

## Summary

### Before Fix:

```typescript
// ❌ Client SDK in server route
import { db } from '@/lib/firebase/config';
const doc = await getDoc(doc(db, 'payments', id));
// Error: "Client is offline"
```

### After Fix:

```typescript
// ✅ Admin SDK in server route
import { adminFirestore } from '@/lib/firebase/admin';
const doc = await adminFirestore.collection('payments').doc(id).get();
// Success: No offline errors
```

---

## Need Help?

If you encounter issues:

1. Check the full E2E test report: `docs/E2E_TEST_REPORT.md`
2. Review server logs in terminal
3. Check browser console for errors
4. Verify all environment variables are set
5. Ensure Firebase Admin credentials are valid

---

**Last Updated:** 2025-10-24
**Status:** ✅ Ready for Testing
