const { MongoMemoryReplSet } = require('mongodb-memory-server');

// One throwaway MongoDB for the whole run; each test file uses its own database.
module.exports = async () => {
  // A replica set (of one member) because transactions require it.
  const server = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  globalThis.__MONGO_SERVER__ = server;
  process.env.MONGO_TEST_URI = server.getUri();
};
