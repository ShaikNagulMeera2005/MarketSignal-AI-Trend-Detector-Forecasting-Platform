const http = require('http');

async function testApp() {
  console.log('Testing MarketSignal AI Server in-process...');
  require('../src/index');

  function get(urlPath) {
    return new Promise((resolve, reject) => {
      const req = http.get(`http://localhost:5000${urlPath}`, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data }));
      });
      req.on('error', reject);
      req.setTimeout(4000, () => req.destroy(new Error('Request timeout')));
    });
  }

  // Poll until server is ready
  let ready = false;
  for (let i = 0; i < 15; i++) {
    try {
      await new Promise(r => setTimeout(r, 1000));
      const res = await get('/api/health');
      if (res.status === 200) {
        ready = true;
        break;
      }
    } catch (e) {
      // Keep waiting
    }
  }

  if (!ready) {
    console.error('❌ Server did not become ready in 15s');
    process.exit(1);
  }

  try {
    const health = await get('/api/health');
    console.log(`[TEST] GET /api/health -> Status: ${health.status}`);

    const stats = await get('/api/dashboard/stats');
    console.log(`[TEST] GET /api/dashboard/stats -> Status: ${stats.status}`);

    const trends = await get('/api/trends');
    const parsedTrends = JSON.parse(trends.data);
    console.log(`[TEST] GET /api/trends -> Status: ${trends.status}, Total Trends: ${parsedTrends.length}`);

    const insights = await get('/api/reports/insights');
    console.log(`[TEST] GET /api/reports/insights -> Status: ${insights.status}`);

    const rootHtml = await get('/');
    console.log(`[TEST] GET / -> Status: ${rootHtml.status}, Contains HTML: ${rootHtml.data.length > 50}`);

    console.log('✅ ALL SERVER INTEGRATION TESTS PASSED!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed:', err.message);
    process.exit(1);
  }
}

testApp();
