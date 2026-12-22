const schedulerService = require('../services/schedulerService');

exports.getStatus = async (req, res) => {
  try {
    const status = await schedulerService.getStatus();
    return res.json(status);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch scheduler status.' });
  }
};

exports.updateConfig = async (req, res) => {
  try {
    const updated = await schedulerService.updateConfig(req.body || {});
    return res.json({ message: 'Automated scheduler configuration updated.', config: updated });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update scheduler config.' });
  }
};

exports.runNow = async (req, res) => {
  try {
    const result = await schedulerService.runSweepNow('manual');
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Scheduled sweep failed.' });
  }
};
