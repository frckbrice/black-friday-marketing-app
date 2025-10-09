# Payment Debugging Checklist

## Issue: Payment not reaching user's phone

### Quick Answer

**YES, both ORDER and GAME payments use the SAME NOKASH API credentials and flow.**

Both payment types:

- Use the same API endpoint: `/api/payment/initiate`
- Use the same NOKASH credentials from environment variables
- Follow the exact same payment initiation process
- Only differ in the `paymentType` field and callback URL

---

## Step-by-Step Debugging

### 1. Check NOKASH Credentials

**Location:** Environment variables (`.env.local` or deployment environment)

Required variables:

```bash
# Production (preferred)
NOKASH_INTEGRATOR_KEY_PROD=your_prod_integrator_key
NOKASH_APPLICATION_KEY_PROD=your_prod_application_key

# Test/Sandbox (fallback)
NOKASH_INTEGRATOR_KEY_TEST=your_test_integrator_key
NOKASH_APPLICATION_KEY_TEST=your_test_application_key
```

**Check:**

- [ ] Environment variables are set correctly
- [ ] Using PRODUCTION keys (not test keys)
- [ ] Keys are active and not expired
- [ ] Keys have correct permissions for mobile money payments

### 2. Verify NOKASH API Request

After adding debug logs with custom logger, check terminal output when payment is initiated:

```
[PAYMENT] NOKASH Payment Request: {
  paymentType: 'ORDER',
  orderId: 'xxx',
  amount: 1000,
  currency: 'XAF',
  paymentMethod: 'MTN_MOMO',
  phone: '237***',  // Should show 237 prefix
  country: 'CM',
  payment_type: 'CM_MOBILEMONEY',
  environment: 'production' or 'development',
  hasIntegratorKey: true,  // MUST be true
  hasApplicationKey: true, // MUST be true
  callbackUrl: 'https://your-domain.com/api/payment/order-callback'
}
```

**Verify:**

- [ ] `hasIntegratorKey` is `true`
- [ ] `hasApplicationKey` is `true`
- [ ] Phone number has correct format: `237XXXXXXXXX`
- [ ] `payment_type` is `CM_MOBILEMONEY`
- [ ] `environment` matches your intent (production for real payments)

### 3. Check NOKASH API Response

Terminal should show:

```
[PAYMENT] NOKASH API Response: {
  status: 'REQUEST_OK',          // MUST be REQUEST_OK for success
  message: 'Transaction initiated',
  hasData: true,
  dataStatus: 'PENDING',         // Initial status should be PENDING
  nokashTransactionId: 'NK_xxx', // NOKASH transaction ID
  orderId: 'your_order_id',
  phone: '237***'
}
```

**Verify:**

- [ ] `status` is `'REQUEST_OK'`
- [ ] `hasData` is `true`
- [ ] `dataStatus` is `'PENDING'` (initial state)
- [ ] `nokashTransactionId` exists

### 4. Common Issues & Solutions

#### Issue: Keys are undefined

**Symptom:** `hasIntegratorKey: false` or `hasApplicationKey: false`
**Solution:**

1. Check `.env.local` file exists in project root
2. Verify environment variable names are exact
3. Restart development server after adding env vars
4. For production: verify Vercel/deployment platform has env vars set

#### Issue: Using TEST credentials

**Symptom:** Payments "succeed" but user never receives prompt
**Solution:**

- Test credentials often don't trigger real SMS/USSD prompts
- Switch to PRODUCTION credentials
- Contact NOKASH support to verify test environment behavior

#### Issue: Wrong phone number format

**Symptom:** API returns error about invalid phone
**Solution:**

- MTN Mobile Money: `237 67X XXX XXX` or `237 68X XXX XXX`
- Orange Money: `237 69X XXX XXX` or `237 65X XXX XXX`
- Phone must start with `237` (Cameroon country code)

#### Issue: NOKASH service down

**Symptom:** Timeout or 5xx errors from NOKASH
**Solution:**

- Check NOKASH API status
- Contact NOKASH support
- Check if your NOKASH account is active

### 5. Test with Known Working Phone

**Test Procedure:**

1. Use a phone number you know works with MTN Mobile Money or Orange Money
2. Ensure the phone has active mobile money service
3. Ensure sufficient balance
4. Try a small amount first (50 XAF minimum)
5. Check if phone receives USSD prompt within 30 seconds

### 6. Compare with Game Payment

Since both use the same API:

**Test Game Payment:**

1. Go to a game page
2. Try to purchase a ticket
3. Check if payment prompt appears on phone

**If game payment works but order payment doesn't:**

- Compare the debug logs from both
- Check if there are any differences in the request payload
- Verify both use the same credentials

**If both don't work:**

- Issue is with NOKASH configuration or credentials
- Not specific to order or game payments

### 7. Verify Callback URL is Accessible

**Check:**

```bash
# For ORDER payments
https://your-domain.com/api/payment/order-callback

# For GAME payments
https://your-domain.com/api/payment/callback/nokash
```

- [ ] URLs are publicly accessible (not localhost)
- [ ] HTTPS is enabled (NOKASH requires secure callback)
- [ ] No firewall blocking NOKASH webhook IPs

### 8. Monitor Payment Status

After initiating payment:

1. Check Firebase Console → `payments` collection
2. Find the payment document by transaction ID
3. Monitor status changes:
   - Initial: `PENDING`
   - User confirms: `SUCCESS`
   - User rejects: `FAILED` or `CANCELLED`
   - Timeout: `EXPIRED`

---

## Next Steps

1. **Enable debug logs** (already done)
2. **Trigger a test payment** from order modal
3. **Check terminal output** for the debug logs
4. **Share the logs** if issue persists:
   - NOKASH Payment Request log
   - NOKASH API Response log
   - Any error messages

---

## Contact Information

**NOKASH Support:**

- Documentation: Check your NOKASH API documentation
- Support: Contact your NOKASH account manager
- Verify your credentials are active and have proper permissions

**Environment Variables to Check:**

```bash
# In your terminal or Vercel dashboard
echo $NOKASH_INTEGRATOR_KEY_PROD
echo $NOKASH_APPLICATION_KEY_PROD
echo $NOKASH_INTEGRATOR_KEY_TEST
echo $NOKASH_APPLICATION_KEY_TEST
echo $APP_URL
echo $NEXT_PUBLIC_APP_URL
```

---

## Summary

✅ **ORDER and GAME payments use IDENTICAL configuration**
✅ **Both use the same NOKASH API credentials**
✅ **Debug logs now enabled for troubleshooting**
✅ **Most likely issue: Test credentials or inactive NOKASH account**

**Next:** Test a payment and check the terminal logs!
