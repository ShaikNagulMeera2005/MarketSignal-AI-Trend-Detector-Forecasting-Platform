const { v4: uuidv4 } = require('uuid');
const trendPipeline = require('../services/trendPipeline');

exports.startScan = async (req, res) => {
  try {
    const { keyword, urls = [], categories = [], includeLiveSearch = true } = req.body;
    const scanId = uuidv4();

    trendPipeline.runPipeline({ scanId, keyword, urls, categories, includeLiveSearch });

    return res.status(202).json({
      message: 'Real-time trend discovery pipeline initiated.',
      scanId,
      status: 'in_progress',
      initialStep: 1,
      totalSteps: 10
    });
  } catch (error) {
    console.error('[DiscoveryController.startScan] Error:', error);
    return res.status(500).json({ error: 'Failed to start market scan pipeline.' });
  }
};

exports.getScanStatus = async (req, res) => {
  try {
    const { scanId } = req.params;
    const scan = await trendPipeline.getScanStatus(scanId);

    if (!scan) {
      return res.status(404).json({ error: 'Scan session not found.' });
    }

    return res.json(scan);
  } catch (error) {
    console.error('[DiscoveryController.getScanStatus] Error:', error);
    return res.status(500).json({ error: 'Failed to retrieve scan status.' });
  }
};

exports.streamScan = async (req, res) => {
  const { scanId } = req.params;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const current = await trendPipeline.getScanStatus(scanId);
  if (current) {
    res.write(`data: ${JSON.stringify({ type: 'progress', scan: current })}\n\n`);
    if (current.status === 'completed' || current.status === 'failed') {
      res.write(`data: ${JSON.stringify({ type: current.status === 'completed' ? 'complete' : 'error', scan: current })}\n\n`);
      return res.end();
    }
  }

  const emitter = trendPipeline.getEmitter();
  const listener = (payload) => {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
    if (payload.type === 'complete' || payload.type === 'error') {
      emitter.off(scanId, listener);
      res.end();
    }
  };

  emitter.on(scanId, listener);
  const heartbeat = setInterval(() => {
    res.write(': ping\n\n');
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    emitter.off(scanId, listener);
  });
};

exports.getScanHistory = async (req, res) => {
  try {
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 15);
    const history = await trendPipeline.getRecentScans(limit);
    return res.json(history);
  } catch (error) {
    console.error('[DiscoveryController.getScanHistory] Error:', error);
    return res.status(500).json({ error: 'Failed to fetch scan history.' });
  }
};

exports.quickScan = async (req, res) => {
  try {
    const defaultKeyword = req.body.keyword || 'Artificial Intelligence & Autonomous Agents';
    const defaultUrls = [
      'https://news.ycombinator.com',
      'https://techcrunch.com/category/artificial-intelligence/feed/',
      'https://venturebeat.com/category/ai/feed/',
      'https://github.com/trending'
    ];
    const scanId = uuidv4();
    trendPipeline.runPipeline({
      scanId,
      keyword: defaultKeyword,
      urls: defaultUrls,
      categories: ['AI & Enterprise Automation', 'Developer Tools'],
      includeLiveSearch: true
    });

    return res.status(202).json({
      message: 'Real-time market scan dispatched.',
      scanId
    });
  } catch (error) {
    console.error('[DiscoveryController.quickScan] Error:', error);
    return res.status(500).json({ error: 'Quick scan failed.' });
  }
};
