const app = require('./app');
const { connectDatabase } = require('./config/db');
const env = require('./config/env');

async function start() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is missing (see backend/.env.example)');
  }

  await connectDatabase(env.mongodbUri);

  app.listen(env.port, (error) => {
    if (error) throw error;
    process.stdout.write(`API listening on http://localhost:${env.port}\n`);
  });
}

start().catch((error) => {
  process.stderr.write(`Startup failed: ${error.message}\n`);
  process.exit(1);
});
