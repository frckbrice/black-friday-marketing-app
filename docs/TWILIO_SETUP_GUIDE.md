# Twilio SMS Setup Guide for Production

This guide will help you set up Twilio SMS for your lottery app to enable phone authentication in production.

## 🎯 Why Twilio?

- ✅ **Global Coverage**: Works in 180+ countries including Cameroon
- ✅ **Reliable Delivery**: 99%+ delivery rates
- ✅ **Quick Setup**: 5-minute configuration
- ✅ **Affordable**: ~$0.0075 per SMS to Cameroon
- ✅ **Scale Ready**: Handles millions of SMS

## 📱 Step-by-Step Setup

### 1. Create Twilio Account

1. **Visit**: https://www.twilio.com/try-twilio
2. **Sign up** with your business email
3. **Verify your phone number** (Twilio requirement)
4. **Get $15 trial credit** (enough for ~2000 SMS)

### 2. Get Your Credentials

After account creation:

1. **Go to**: Twilio Console Dashboard
2. **Copy these values**:
   - **Account SID**: `ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`
   - **Auth Token**: Click "Show" to reveal
   - **From Number**: We'll get this in next step

### 3. Buy a Phone Number

1. **Navigate to**: Phone Numbers → Manage → Buy a number
2. **Select Country**: United States (works globally)
3. **Capabilities**: ✅ SMS (Voice optional)
4. **Buy Number**: ~$1/month
5. **Copy the number**: Format `+1234567890`

### 4. Configure Environment Variables

Add these to your `.env.production` file:

```bash
# Twilio SMS Configuration
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_FROM_NUMBER=+1234567890

# Set to production
NODE_ENV=production
```

### 5. Test Your Setup

```bash
# Test Twilio API directly
curl -X POST https://api.twilio.com/2010-04-01/Accounts/YOUR_SID/Messages.json \
  -u YOUR_SID:YOUR_AUTH_TOKEN \
  -d "To=+237XXXXXXXXX" \
  -d "From=+1234567890" \
  -d "Body=Test SMS from your lottery app"
```

Expected response:

```json
{
  "sid": "SMxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "status": "sent",
  "to": "+237XXXXXXXXX"
}
```

### 6. Deploy with Environment Variables

#### Vercel Deployment:

```bash
# Set environment variables in Vercel
vercel env add TWILIO_ACCOUNT_SID
vercel env add TWILIO_AUTH_TOKEN
vercel env add TWILIO_FROM_NUMBER
vercel env add NODE_ENV production
```

#### Other Platforms:

- **Netlify**: Site settings → Environment variables
- **Railway**: Variables tab
- **Heroku**: Settings → Config Vars

## 🧪 Testing Production SMS

### Test with Your App API:

```bash
# Test verification SMS
curl -X POST https://your-app.vercel.app/api/notifications/send-sms \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+237XXXXXXXXX",
    "type": "verification"
  }'
```

Expected response:

```json
{
  "success": true,
  "messageId": "SMxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
  "message": "SMS sent via Twilio",
  "provider": "Twilio"
}
```

### Test Complete Phone Auth:

1. **Send Code**: Use your app's phone auth form
2. **Receive SMS**: Check your phone for verification code
3. **Verify Code**: Complete authentication flow
4. **Check Firebase**: User should be created

## 💰 Twilio Pricing

| Region       | Cost per SMS | Notes             |
| ------------ | ------------ | ----------------- |
| Cameroon     | $0.0075      | ~4 FCFA           |
| USA          | $0.0075      | Standard rate     |
| Europe       | $0.0075-0.01 | Varies by country |
| Trial Credit | $15          | ~2000 SMS free    |

### Monthly Costs Estimate:

- **1,000 SMS/month**: ~$7.50
- **5,000 SMS/month**: ~$37.50
- **10,000 SMS/month**: ~$75.00
- **Phone Number**: $1/month

## 🔐 Security Best Practices

### 1. Protect Your Credentials

```bash
# Never commit these to git
echo "TWILIO_AUTH_TOKEN=*" >> .gitignore
echo ".env.production" >> .gitignore
```

### 2. Use Environment Variables Only

```javascript
// ✅ Good
const authToken = process.env.TWILIO_AUTH_TOKEN;

// ❌ Bad - Never hardcode
const authToken = 'your_token_here';
```

### 3. Monitor Usage

- **Set up alerts** in Twilio Console
- **Monitor costs** monthly
- **Check delivery rates** regularly

## 📊 Monitoring & Analytics

### Twilio Console Analytics:

1. **SMS Logs**: See all sent messages
2. **Delivery Reports**: Success/failure rates
3. **Error Codes**: Debug failed deliveries
4. **Usage Stats**: Track volumes and costs

### Error Codes to Watch:

- **21211**: Invalid phone number
- **21614**: Unable to route (bad format)
- **30007**: Message delivery failed

## 🚨 Troubleshooting

### Common Issues:

#### 1. SMS Not Received

```bash
# Check phone number format
# ✅ Correct: +237XXXXXXXXX
# ❌ Wrong: 237XXXXXXXXX, 0XXXXXXXXX
```

#### 2. Authentication Failed

```bash
# Verify credentials in .env
echo $TWILIO_ACCOUNT_SID
echo $TWILIO_AUTH_TOKEN
```

#### 3. Number Not Purchased

```bash
# Error: "From number not owned by account"
# Solution: Buy a Twilio phone number
```

#### 4. Rate Limiting

```bash
# Twilio has default rate limits
# Contact support to increase if needed
```

## 📈 Scaling Considerations

### When to Scale:

- **> 10,000 SMS/month**: Consider dedicated short code
- **Multiple Countries**: Buy local numbers
- **High Volume**: Contact Twilio for enterprise rates

### Optimization Tips:

1. **Use SMS Templates** for common messages
2. **Implement retry logic** for failed deliveries
3. **Cache verification codes** to avoid duplicate sends
4. **Monitor delivery rates** by country

## 🎯 Production Checklist

Before going live:

- [ ] Twilio account verified
- [ ] Phone number purchased
- [ ] Environment variables set
- [ ] Test SMS sent successfully
- [ ] Phone auth flow tested
- [ ] Error handling implemented
- [ ] Usage monitoring set up
- [ ] Costs budgeted

## 📞 Support

### Twilio Support:

- **Documentation**: https://www.twilio.com/docs/sms
- **Support**: Console → Help & Support
- **Community**: Twilio Discord/Stack Overflow

### Common Use Cases:

1. **Verification SMS**: What you're implementing
2. **Notifications**: Order updates, alerts
3. **Marketing**: Promotional messages (with opt-in)
4. **Two-Factor Auth**: Security codes

Your lottery app is now ready for production SMS with Twilio! 🚀
