const mongoose = require('mongoose');
const env = require('../config/env');

function getHealth() {
  const database = mongoose.STATES[mongoose.connection.readyState];

  return {
    status: database === 'connected' ? 'ok' : 'degraded',
    database,
    uptime: Math.round(process.uptime()),
    // Which commit is running, to check what the last deployment put online.
    version: env.commit?.slice(0, 7) ?? null,
  };
}

module.exports = { getHealth };
