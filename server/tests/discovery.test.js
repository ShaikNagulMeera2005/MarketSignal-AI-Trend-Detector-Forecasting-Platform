const trendPipeline = require('../src/services/trendPipeline');
const { connectDB } = require('../src/config/db');

async function testDiscovery() {
  console.log('Testing 10-Step Trend Discovery Pipeline...');
  await connectDB();

  const scanState = await trendPipeline.runPipeline({
    keyword: 'Autonomous Agentic Workflows',
    urls: [
      'https://techcrunch.com/category/artificial-intelligence',
      'https://venturebeat.com/category/ai'
    ],
    categories: ['AI & Enterprise Automation']
  });

  console.log('Status:', scanState.status);
  console.log('Progress:', scanState.progress + '%');
  console.log('Total Trends Detected:', scanState.results?.totalTrends);
  console.log('Total Signals Saved:', scanState.results?.totalSignals);

  if (scanState.status === 'completed' && scanState.results?.totalTrends > 0 && scanState.results?.totalSignals > 0) {
    console.log('✅ TREND DISCOVERY PIPELINE TEST PASSED!');
    process.exit(0);
  } else {
    console.error('❌ Expected non-zero trends and signals from live discovery pipeline.');
    process.exit(1);
  }
}

testDiscovery();
