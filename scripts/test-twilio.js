#!/usr/bin/env node

/**
 * Twilio SMS Test Script
 * Tests Twilio SMS functionality before production deployment
 *
 * Usage:
 * node scripts/test-twilio.js +237XXXXXXXXX
 */

const https = require('https');
const { Buffer } = require('buffer');

// Configuration (replace with your actual credentials)
const TWILIO_ACCOUNT_SID =
  process.env.TWILIO_ACCOUNT_SID || 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
const TWILIO_AUTH_TOKEN =
  process.env.TWILIO_AUTH_TOKEN || 'your_auth_token_here';
const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER || '+1234567890';

// Get phone number from command line
const toNumber = process.argv[2];

if (!toNumber) {
  console.error('❌ Usage: node scripts/test-twilio.js +237XXXXXXXXX');
  process.exit(1);
}

if (
  !TWILIO_ACCOUNT_SID.startsWith('AC') ||
  TWILIO_AUTH_TOKEN === 'your_auth_token_here'
) {
  console.error(
    '❌ Please set your Twilio credentials in environment variables:'
  );
  console.error(
    '   export TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
  );
  console.error('   export TWILIO_AUTH_TOKEN=your_auth_token_here');
  console.error('   export TWILIO_FROM_NUMBER=+1234567890');
  process.exit(1);
}

async function testTwilioSMS() {
  console.log('🧪 Testing Twilio SMS...');
  console.log(`📱 From: ${TWILIO_FROM_NUMBER}`);
  console.log(`📱 To: ${toNumber}`);

  const message = `🎰 Test SMS from your Lottery App! Verification code: ${Math.floor(100000 + Math.random() * 900000)}`;

  const postData = new URLSearchParams({
    To: toNumber,
    From: TWILIO_FROM_NUMBER,
    Body: message,
  }).toString();

  const auth = Buffer.from(
    `${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`
  ).toString('base64');

  const options = {
    hostname: 'api.twilio.com',
    port: 443,
    path: `/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(postData),
    },
  };

  return new Promise((resolve, reject) => {
    const req = https.request(options, res => {
      let data = '';

      res.on('data', chunk => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);

          if (res.statusCode === 201) {
            console.log('✅ SMS sent successfully!');
            console.log(`📨 Message SID: ${response.sid}`);
            console.log(`📊 Status: ${response.status}`);
            console.log(`💰 Price: ${response.price} ${response.price_unit}`);
            console.log('📱 Check your phone for the SMS!');
            resolve(response);
          } else {
            console.error('❌ SMS failed to send:');
            console.error(`   Status: ${res.statusCode}`);
            console.error(`   Error: ${response.message || response.detail}`);
            if (response.code) {
              console.error(`   Code: ${response.code}`);
            }
            reject(new Error(response.message || 'SMS failed'));
          }
        } catch (error) {
          console.error('❌ Failed to parse response:', error.message);
          console.error('Raw response:', data);
          reject(error);
        }
      });
    });

    req.on('error', error => {
      console.error('❌ Request failed:', error.message);
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

// Common Twilio error codes
const ERROR_CODES = {
  21211: '❌ Invalid phone number format',
  21614: '❌ Unable to route to phone number',
  21608: '❌ Phone number not reachable',
  30007: '❌ Message delivery failed',
  30008: '❌ Message delivery unknown',
  20003: '❌ Authentication failed - check credentials',
  20404: '❌ Account not found - check Account SID',
};

async function main() {
  try {
    await testTwilioSMS();
    console.log('\n🎉 Twilio SMS test completed successfully!');
    console.log('📋 Next steps:');
    console.log('   1. Set these environment variables in production');
    console.log('   2. Deploy your app');
    console.log('   3. Test phone authentication in production');
  } catch (error) {
    console.log('\n❌ Twilio SMS test failed!');

    // Try to provide helpful error message
    if (error.message && ERROR_CODES[error.message]) {
      console.log(ERROR_CODES[error.message]);
    }

    console.log('\n🔧 Troubleshooting:');
    console.log('   1. Check your Twilio credentials');
    console.log('   2. Verify phone number format (+237XXXXXXXXX)');
    console.log('   3. Ensure you have SMS credit in Twilio');
    console.log('   4. Check Twilio Console for detailed logs');

    process.exit(1);
  }
}

main();
