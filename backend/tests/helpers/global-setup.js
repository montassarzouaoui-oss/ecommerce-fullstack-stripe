const { MongoMemoryServer } = require('mongodb-memory-server');

// One throwaway MongoDB for the whole run; each test file uses its own database.
module.exports = async () => {
  const server = await MongoMemoryServer.create();
  globalThis.__MONGO_SERVER__ = server;
  process.env.MONGO_TEST_URI = server.getUri();
};
