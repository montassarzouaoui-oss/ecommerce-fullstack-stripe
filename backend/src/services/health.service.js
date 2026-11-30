const mongoose = require('mongoose');

function getHealth() {
  const database = mongoose.STATES[mongoose.connection.readyState];

  return {
    status: database === 'connected' ? 'ok' : 'degraded',
    database,
    uptime: Math.round(process.uptime()),
  };
}

module.exports = { getHealth };
