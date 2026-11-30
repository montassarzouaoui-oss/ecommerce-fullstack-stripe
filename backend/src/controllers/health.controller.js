const healthService = require('../services/health.service');

function getHealth(req, res) {
  const health = healthService.getHealth();
  res.status(health.status === 'ok' ? 200 : 503).json(health);
}

module.exports = { getHealth };
