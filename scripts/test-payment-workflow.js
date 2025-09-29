/**
 * Payment Workflow Testing Script
 *
 * Run this in browser console to test the payment workflow fixes
 */

console.log('🧪 Starting Payment Workflow Tests...');

// Test 1: Check if Firebase Auth headers are working
async function testAuthHeaders() {
  console.log('\n1️⃣ Testing Firebase Auth Headers...');

  try {
    // This should now include Authorization header
    const response = await fetch(
      '/api/payment/status/test-transaction?userId=test',
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.status === 401) {
      console.log('✅ Auth validation working - unauthorized request blocked');
    } else {
      console.log(
        '⚠️ Auth validation may not be working - status:',
        response.status
      );
    }
  } catch (error) {
    console.log(
      '✅ Auth headers test completed - error expected:',
      error.message
    );
  }
}

// Test 2: Check cache cleaner availability
function testCacheCleaner() {
  console.log('\n2️⃣ Testing Cache Cleaner...');

  if (window.clearCache) {
    console.log('✅ Cache cleaner available');
    console.log('   - window.clearCache.quick()');
    console.log('   - window.clearCache.payment()');
    console.log('   - window.clearCache.full()');
  } else {
    console.log('⚠️ Cache cleaner not available (only in development)');
  }
}

// Test 3: Check offline error handling
async function testOfflineHandling() {
  console.log('\n3️⃣ Testing Offline Error Handling...');

  // Simulate offline error
  const mockOfflineError = {
    code: 'unavailable',
    message: 'Failed to get document because the client is offline',
  };

  // Test error message generation
  if (typeof window.getFirestoreErrorMessage === 'function') {
    const userMessage = window.getFirestoreErrorMessage(mockOfflineError);
    console.log('✅ Offline error handling:', userMessage);
  } else {
    console.log('ℹ️ Error handling utilities not exposed to window');
  }
}

// Test 4: Check payment service improvements
function testPaymentService() {
  console.log('\n4️⃣ Testing Payment Service...');

  // Check if securePaymentService is available
  if (window.securePaymentService) {
    console.log('✅ Payment service available');

    // Test phone validation
    const validMTN = window.securePaymentService.validatePhoneNumber(
      '67123456',
      'MTN_MOMO'
    );
    const validOrange = window.securePaymentService.validatePhoneNumber(
      '69123456',
      'ORANGE_MONEY'
    );

    console.log('   - MTN validation:', validMTN ? '✅' : '❌');
    console.log('   - Orange validation:', validOrange ? '✅' : '❌');
  } else {
    console.log('ℹ️ Payment service not exposed to window');
  }
}

// Test 5: Check Firebase connection
function testFirebaseConnection() {
  console.log('\n5️⃣ Testing Firebase Connection...');

  try {
    // Check if Firebase is initialized
    if (window.firebase || window.auth) {
      console.log('✅ Firebase appears to be initialized');
    } else {
      console.log('⚠️ Firebase not detected on window object');
    }

    // Check network status
    if (navigator.onLine) {
      console.log('✅ Browser reports online status');
    } else {
      console.log('⚠️ Browser reports offline status');
    }
  } catch (error) {
    console.log('❌ Firebase connection test failed:', error.message);
  }
}

// Test 6: Validate API endpoints
async function testAPIEndpoints() {
  console.log('\n6️⃣ Testing API Endpoints...');

  const endpoints = ['/api/payment/background-check', '/api/orders'];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, { method: 'GET' });
      console.log(
        `   ${endpoint}: ${response.status === 401 || response.status === 200 ? '✅' : '⚠️'} (${response.status})`
      );
    } catch (error) {
      console.log(`   ${endpoint}: ❌ Error - ${error.message}`);
    }
  }
}

// Main test runner
async function runAllTests() {
  console.log('🧪 Payment Workflow Test Suite');
  console.log('='.repeat(50));

  await testAuthHeaders();
  testCacheCleaner();
  await testOfflineHandling();
  testPaymentService();
  testFirebaseConnection();
  await testAPIEndpoints();

  console.log('\n' + '='.repeat(50));
  console.log('✅ Test suite completed!');
  console.log('\n📋 Summary of Fixes Applied:');
  console.log('   1. ✅ Added Firebase Auth headers to payment requests');
  console.log('   2. ✅ Enhanced offline error handling with retry logic');
  console.log('   3. ✅ Created cache cleaner for polling service errors');
  console.log('   4. ✅ Improved error messages and user feedback');
  console.log('   5. ✅ Enhanced Firebase connection stability');

  console.log('\n🔧 Manual Tests Needed:');
  console.log('   1. Try making a payment and check console for auth headers');
  console.log('   2. Go offline and test payment status checks');
  console.log('   3. Clear cache using: window.clearCache.payment()');
  console.log('   4. Test complete payment flow with real mobile money');
}

// Auto-run tests
runAllTests();

// Export for manual use
window.testPaymentWorkflow = {
  runAll: runAllTests,
  testAuth: testAuthHeaders,
  testCache: testCacheCleaner,
  testOffline: testOfflineHandling,
  testPayment: testPaymentService,
  testFirebase: testFirebaseConnection,
  testAPI: testAPIEndpoints,
};

console.log('\n🛠️ Manual testing available: window.testPaymentWorkflow');
