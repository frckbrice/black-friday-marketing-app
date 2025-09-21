# SMS and Phone Verification Setup Guide

This guide explains how to set up SMS functionality for your lottery app with multiple options, including Firebase Phone Auth (recommended) and third-party SMS providers.

## 🎯 Overview

The app supports multiple SMS providers with automatic failover:

1. **Firebase Phone Auth** (Recommended for verification)
2. **Orange Cameroon SMS** (Primary for Cameroon)
3. **MTN Cameroon SMS** (Secondary for Cameroon)
4. **Twilio SMS** (International fallback)
5. **Local SMS Gateway** (Custom provider)

**Note**: NOKASH is a payment provider, not an SMS provider. The previous implementation has been corrected.

## 🔥 Option 1: Firebase Phone Authentication (Recommended)

Firebase Phone Auth is the **best option** for phone verification because:

- ✅ **Free**: No additional costs for SMS verification
- ✅ **Reliable**: Google's infrastructure ensures high delivery rates
- ✅ **Secure**: Built-in anti-abuse protection with reCAPTCHA
- ✅ **Global**: Works worldwide without additional setup
- ✅ **Integrated**: Seamlessly works with Firebase Auth

### Setup Steps:

#### 1. Enable Phone Authentication in Firebase Console

```bash
1. Go to Firebase Console → Authentication → Sign-in method
2. Enable "Phone" sign-in provider
3. Add your domain to authorized domains
4. Configure reCAPTCHA (automatically handled)
```

#### 2. Update Firebase Security Rules

```javascript
// Firestore Rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow phone number verification
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

#### 3. Configure Environment Variables

```bash
# Firebase configuration (already set)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
# ... other Firebase config
```

#### 4. Usage in Components

```typescript
import FirebasePhoneVerification from '@/components/auth/FirebasePhoneVerification';

function MyComponent() {
  const handleVerificationSuccess = (phoneNumber: string) => {
    console.log('Phone verified:', phoneNumber);
    // Update user profile with verified phone
  };

  return (
    <FirebasePhoneVerification
      onVerificationSuccess={handleVerificationSuccess}
      onError={(error) => console.error(error)}
    />
  );
}
```

## 📱 Option 2: Orange Cameroon SMS (Primary for Cameroon)

Orange Cameroon is the largest mobile operator in Cameroon with the best SMS delivery rates.

### Setup Steps:

#### 1. Register with Orange Cameroon Business

```bash
1. Visit https://orange.cm/enterprise
2. Contact Orange Business Services
3. Request SMS API access
4. Get API credentials (Client ID, Token, API URL)
```

#### 2. Configure Environment Variables

```bash
# Orange Cameroon SMS Configuration
ORANGE_SMS_API_URL=https://api.orange.com/oauth/v2/token
ORANGE_SMS_API_TOKEN=your_orange_access_token
ORANGE_SMS_CLIENT_ID=your_orange_client_id
ORANGE_SMS_SENDER=LOTTERY
```

#### 3. Test Configuration

```bash
# Test SMS sending (Orange API format)
curl -X POST https://api.orange.com/smsmessaging/v1/outbound/your_client_id/requests \
  -H "Authorization: Bearer your_token" \
  -H "Content-Type: application/json" \
  -d '{
    "outboundSMSMessageRequest": {
      "address": ["tel:+237XXXXXXXXX"],
      "senderAddress": "tel:LOTTERY",
      "outboundSMSTextMessage": {
        "message": "Test message"
      }
    }
  }'
```

## 📱 Option 3: MTN Cameroon SMS (Secondary for Cameroon)

MTN Cameroon is the second largest mobile operator in Cameroon.

### Setup Steps:

#### 1. Register with MTN Cameroon Business

```bash
1. Visit https://mtn.cm/business
2. Contact MTN Business Services
3. Request SMS API access
4. Get API credentials
```

#### 2. Configure Environment Variables

```bash
# MTN Cameroon SMS Configuration
MTN_SMS_API_URL=https://api.mtn.cm/v1/sms
MTN_SMS_API_TOKEN=your_mtn_api_token
MTN_SMS_SENDER_ID=LOTTERY
```

#### 3. Test Configuration

```bash
# Test SMS sending (Generic format - may need adjustment)
curl -X POST https://api.mtn.cm/v1/sms/send \
  -H "Authorization: Bearer your_token" \
  -H "Content-Type: application/json" \
  -d '{
    "from": "LOTTERY",
    "to": "+237XXXXXXXXX",
    "text": "Test message",
    "type": "text"
  }'
```

## 🌍 Option 4: Twilio SMS (International)

Twilio provides reliable SMS globally.

### Setup Steps:

#### 1. Create Twilio Account

```bash
1. Visit https://twilio.com
2. Sign up and verify account
3. Get Account SID and Auth Token
4. Buy phone number
```

#### 2. Configure Environment Variables

```bash
# Twilio Configuration
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_FROM_NUMBER=+1234567890
```

#### 3. Test Configuration

```bash
# Test with curl
curl -X POST https://api.twilio.com/2010-04-01/Accounts/your_sid/Messages.json \
  -u your_sid:your_auth_token \
  -d "To=+237XXXXXXXXX" \
  -d "From=+1234567890" \
  -d "Body=Test message"
```

## 🏠 Option 5: Local SMS Gateway

For custom or local SMS providers.

### Setup Steps:

#### 1. Configure Your Gateway

```bash
# Local Gateway Configuration
LOCAL_SMS_GATEWAY_URL=http://your-gateway.com/api/sms
LOCAL_SMS_GATEWAY_API_KEY=your_api_key
SMS_SENDER_ID=LOTTERY
```

#### 2. Gateway API Format

Your gateway should accept:

```json
POST /api/sms
{
  "phone": "+237XXXXXXXXX",
  "message": "Your message",
  "sender": "LOTTERY"
}
```

And return:

```json
{
  "messageId": "msg_123456",
  "status": "sent"
}
```

## 🔧 Configuration Priority

The system tries providers in this order:

1. **Verification SMS**: Firebase Phone Auth (client-side)
2. **Other SMS**:
   - Orange Cameroon (for Cameroon numbers)
   - MTN Cameroon (backup for Cameroon)
   - Twilio (international)
   - Local Gateway
   - Mock (development)

## 📊 Cost Comparison

| Provider            | Cost            | Coverage | Reliability |
| ------------------- | --------------- | -------- | ----------- |
| Firebase Phone Auth | Free\*          | Global   | ⭐⭐⭐⭐⭐  |
| Orange Cameroon     | ~20-30 FCFA/SMS | Cameroon | ⭐⭐⭐⭐⭐  |
| MTN Cameroon        | ~25-35 FCFA/SMS | Cameroon | ⭐⭐⭐⭐    |
| Twilio              | ~$0.0075/SMS    | Global   | ⭐⭐⭐⭐⭐  |
| Local Gateway       | Varies          | Regional | ⭐⭐⭐      |

\*Firebase Phone Auth has usage limits but they're very generous for most apps.

## 🔐 Security Best Practices

1. **Rate Limiting**: Implemented automatically
2. **Phone Format Validation**: Built-in validation
3. **reCAPTCHA**: Prevents abuse (Firebase)
4. **Code Expiration**: 10-minute timeout
5. **Audit Logging**: All attempts logged

## 🧪 Testing

### Development Testing

```bash
# All SMS in development uses mock
NODE_ENV=development yarn dev
```

### Production Testing

```bash
# Test specific provider
curl -X POST http://localhost:3000/api/notifications/send-sms \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+237XXXXXXXXX",
    "type": "notification",
    "message": "Test message"
  }'
```

## 🚨 Troubleshooting

### Common Issues

1. **reCAPTCHA not loading**: Check domain configuration
2. **SMS not received**: Verify phone number format
3. **API errors**: Check API credentials and quotas
4. **Rate limiting**: Wait and try again

### Debug Logs

```bash
# Enable debug logs
DEBUG=sms:* yarn dev
```

## 📈 Monitoring

Monitor SMS delivery in:

1. **Firebase Console**: Phone Auth usage
2. **Provider Dashboards**: NOKASH/Twilio analytics
3. **App Logs**: Error tracking and delivery status

## 🎯 Recommendations

For production deployment:

1. **Use Firebase Phone Auth** for all verification SMS
2. **Set up Orange Cameroon** for Cameroon notification SMS (primary)
3. **Configure MTN Cameroon** as backup for Cameroon SMS
4. **Configure Twilio** as international fallback
5. **Monitor usage** and costs regularly
6. **Implement proper error handling** for all providers

This multi-provider approach ensures maximum reliability and cost-effectiveness for your lottery app.
