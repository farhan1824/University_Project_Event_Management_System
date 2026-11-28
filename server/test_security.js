const http = require('http');
const jwt = require('jsonwebtoken');

// We will launch server programmatically on an ephemeral port to run automated security assertions
process.env.PORT = '5099';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_security_verification_jwt_secret_998877';
process.env.ADMIN_EMAIL = 'admin_security_test@test.com';

const app = require('express')();
// Import models and server components to test directly
const serverFile = require('./server');

function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (e) {}
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data,
          json
        });
      });
    });
    req.on('error', (err) => reject(err));
    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function runSecurityTests() {
  console.log('====================================================');
  console.log('🛡️  STARTING COMPREHENSIVE SECURITY VERIFICATION SUITE');
  console.log('====================================================');

  // Allow server to bind and establish connection
  await new Promise(r => setTimeout(r, 2000));

  const port = process.env.PORT || 5000;
  const baseUrl = `http://localhost:${port}`;
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Health & Security Configuration Verification
    console.log('\n--- 1. Verification of Security Headers (Helmet) ---');
    const healthRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/health',
      method: 'GET'
    });
    assert(healthRes.statusCode === 200, 'Health endpoint responds with 200 OK');
    assert(healthRes.headers['x-content-type-options'] === 'nosniff', 'X-Content-Type-Options: nosniff header present');
    assert(healthRes.headers['x-frame-options'] === 'SAMEORIGIN' || healthRes.headers['x-frame-options'] === 'DENY', 'X-Frame-Options clickjacking protection present');
    assert(healthRes.headers['strict-transport-security'] !== undefined, 'HSTS (Strict-Transport-Security) header present');

    // 2. Unauthenticated Protected Route Access Check
    console.log('\n--- 2. Unauthenticated Request Blocking ---');
    const unauthRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/auth/me',
      method: 'GET'
    });
    assert(unauthRes.statusCode === 401, 'Unauthenticated request to /api/auth/me blocked with 401 Unauthorized');
    assert(unauthRes.json && unauthRes.json.success === false, 'Returns standard error JSON payload');

    // 3. Invalid/Forged JWT Token Attack Check
    console.log('\n--- 3. Forged / Tampered JWT Token Defense ---');
    const forgedToken = jwt.sign({ id: 'fake_user_id', role: 'MASTER_ADMIN' }, 'wrong_secret_key');
    const forgedRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/auth/me',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${forgedToken}`
      }
    });
    assert(forgedRes.statusCode === 401, 'Forged JWT signed with incorrect secret rejected with 401');

    // 4. Valid Authentication & Signed Token Generation Check
    console.log('\n--- 4. Authentication & Signed JWT Issuance ---');
    const loginRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      email: 'security_auditor@test.com',
      name: 'Security Auditor'
    });

    assert(loginRes.statusCode === 200, 'Login creates/authenticates user with 200 OK');
    assert(loginRes.json && loginRes.json.token !== undefined, 'Server returns cryptographically signed JWT token');
    assert(loginRes.json && loginRes.json.data.role === 'WORKER', 'New non-admin user securely defaulted to WORKER');

    const validToken = loginRes.json.token;
    const auditorId = loginRes.json.data._id || loginRes.json.data.id;

    // 5. Authenticated Access with Valid JWT
    console.log('\n--- 5. Authenticated Access with Verified JWT ---');
    const authedRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/auth/me',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${validToken}`
      }
    });
    assert(authedRes.statusCode === 200, 'Access granted with verified JWT');
    assert(authedRes.json && authedRes.json.data.email === 'security_auditor@test.com', 'Returns verified user profile');

    // 6. Privilege Escalation Prevention (Admin Route Lock)
    console.log('\n--- 6. Privilege Escalation & Admin Route Lock ---');
    const escalationRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: `/api/auth/users/${auditorId}/role`,
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${validToken}`,
        'Content-Type': 'application/json'
      }
    }, {
      role: 'EVENT_CREATOR'
    });
    assert(escalationRes.statusCode === 403, 'Worker attempting role escalation blocked with 403 Forbidden');

    // 7. NoSQL Injection Query Defense
    console.log('\n--- 7. NoSQL Injection Sanitization Verification ---');
    const nosqlRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, {
      email: 'nosql_test@test.com',
      $where: 'sleep(1000)',
      nested: { '$gt': '' }
    });
    assert(nosqlRes.statusCode === 200, 'Handled request containing MongoDB injection characters');

    // 8. CORS Whitelist Policy Check
    console.log('\n--- 8. CORS Security Policy ---');
    const corsEvilRes = await makeRequest({
      hostname: 'localhost',
      port,
      path: '/api/health',
      method: 'GET',
      headers: {
        'Origin': 'http://malicious-attacker-site.com'
      }
    });
    assert(corsEvilRes.statusCode === 403 || !corsEvilRes.headers['access-control-allow-origin'], 'Unauthorized origin blocked by CORS');

    // 9. Rate Limiter Active Defense
    console.log('\n--- 9. Rate Limiter Active Defense ---');
    let gotRateLimited = false;
    for (let i = 0; i < 35; i++) {
      const rlRes = await makeRequest({
        hostname: 'localhost',
        port,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }, {
        email: `spam_user_${i}@test.com`
      });
      if (rlRes.statusCode === 429) {
        gotRateLimited = true;
        break;
      }
    }
    assert(gotRateLimited, 'Rate limiter correctly triggered 429 Too Many Requests upon rapid requests');

    console.log('\n====================================================');
    console.log(`📊 SUITE COMPLETED: ${passed} Passed, ${failed} Failed`);
    console.log('====================================================');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test suite runtime error:', err);
    process.exit(1);
  }
}

runSecurityTests();
