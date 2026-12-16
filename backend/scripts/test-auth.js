/**
 * auth-test.js — End-to-end authentication smoke test.
 * Run with:  node scripts/test-auth.js
 * Requires the backend server to be running on localhost:5000
 */
const http = require('http');

function apiCall(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (data) headers['Content-Length'] = Buffer.byteLength(data);
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request(
      { hostname: 'localhost', port: 5000, path: '/api' + path, method, headers },
      (res) => {
        let d = '';
        res.on('data', (c) => (d += c));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(d) });
          } catch {
            resolve({ status: res.statusCode, body: d });
          }
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

let passed = 0;
let failed = 0;
function check(label, condition, detail) {
  if (condition) {
    console.log('  PASS  ' + label + (detail ? ' | ' + detail : ''));
    passed++;
  } else {
    console.log('  FAIL  ' + label + (detail ? ' | ' + detail : ''));
    failed++;
  }
}

async function runTests() {
  console.log('\n=== QuizMaster Auth Flow End-to-End Smoke Test ===\n');

  const health = await apiCall('GET', '/health');
  check('Health check', health.status === 200, 'status=' + health.status);

  const testEmail = 'test_' + Date.now() + '@example.com';
  const reg = await apiCall('POST', '/auth/register', { name: 'Test User', email: testEmail, password: 'Test@12345' });
  check('Register new user (201)', reg.status === 201, 'status=' + reg.status);
  check('Register returns JWT', !!reg.body.token);
  check('Register returns user object', !!reg.body.user?.email);
  check('Register does NOT expose passwordHash', !reg.body.user?.passwordHash);

  const dup = await apiCall('POST', '/auth/register', { name: 'Test User', email: testEmail, password: 'Test@12345' });
  check('Duplicate email rejected (400)', dup.status === 400, 'msg=' + dup.body.message);

  const login = await apiCall('POST', '/auth/login', { email: testEmail, password: 'Test@12345' });
  check('Login correct credentials (200)', login.status === 200, 'status=' + login.status);
  check('Login returns JWT', !!login.body.token);
  check('Login returns correct role', login.body.user?.role === 'student');
  check('Login does NOT expose passwordHash', !login.body.user?.passwordHash);

  const wrong = await apiCall('POST', '/auth/login', { email: testEmail, password: 'WrongPassword!' });
  check('Wrong password rejected (401)', wrong.status === 401, 'msg=' + wrong.body.message);

  const unknown = await apiCall('POST', '/auth/login', { email: 'nobody@nowhere.com', password: 'Test@12345' });
  check('Unknown email rejected (401)', unknown.status === 401, 'msg=' + unknown.body.message);

  const me = await apiCall('GET', '/auth/me', null, login.body.token);
  check('GET /auth/me with valid JWT (200)', me.status === 200, 'status=' + me.status);
  check('/auth/me returns correct email', me.body.user?.email === testEmail.toLowerCase());
  check('/auth/me does NOT expose passwordHash', !me.body.user?.passwordHash);

  const badMe = await apiCall('GET', '/auth/me', null, 'INVALID.TOKEN.STRING');
  check('GET /auth/me with bad JWT rejected (401)', badMe.status === 401, 'status=' + badMe.status);

  const noToken = await apiCall('GET', '/auth/me');
  check('GET /auth/me with no token rejected (401)', noToken.status === 401, 'status=' + noToken.status);

  const demo = await apiCall('POST', '/auth/login', { email: 'student@quizplatform.com', password: 'Student@12345' });
  check('Demo student login (200)', demo.status === 200, 'name=' + demo.body.user?.name);
  check('Demo student has student role', demo.body.user?.role === 'student');

  const rbac = await apiCall('GET', '/analytics/instructor', null, demo.body.token);
  check('RBAC: student blocked from instructor route (403)', rbac.status === 403, 'status=' + rbac.status);

  console.log('\nResults: ' + passed + ' passed, ' + failed + ' failed\n');
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(function(err) {
  console.error('\n[Error] Could not connect to server:', err.message);
  console.error('Make sure the backend is running: cd backend && node server.js\n');
  process.exit(1);
});
