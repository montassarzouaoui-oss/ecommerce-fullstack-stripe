const mongoose = require('mongoose');

function connectDatabase(uri) {
  return mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
}

module.exports = { connectDatabase };
