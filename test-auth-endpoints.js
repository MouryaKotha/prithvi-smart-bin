const http = require('http');

function makeRequest(path, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(`http://localhost:5000${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, res => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.write(JSON.stringify(data));
    req.end();
  });
}

async function test() {
  console.log("--- Verifying Auth Endpoints ---");
  
  console.log("\nTesting /api/auth/login (Existing)...");
  try {
    const loginRes = await makeRequest('/api/auth/login', { username: 'testuser', password: 'password123' });
    console.log("Login Response Status:", loginRes.status);
    console.log("Login Response Body:", loginRes.body);
  } catch (e) { console.error("Login test failed:", e.message); }

  console.log("\nTesting /api/auth/forgot-password (New)...");
  try {
    const forgotRes = await makeRequest('/api/auth/forgot-password', { email: 'test@example.com' });
    console.log("Forgot Password Response Status:", forgotRes.status);
  } catch (e) { console.error("Forgot password test failed:", e.message); }

  console.log("\nTesting /api/auth/admin-login (New)...");
  try {
    const adminRes = await makeRequest('/api/auth/admin-login', { email: 'admin@ecopoints.com', password: 'admin123' });
    console.log("Admin Login Response Status:", adminRes.status);
    console.log("Admin Login Response Body:", adminRes.body);
  } catch (e) { console.error("Admin login test failed:", e.message); }
}

test().catch(console.error);
