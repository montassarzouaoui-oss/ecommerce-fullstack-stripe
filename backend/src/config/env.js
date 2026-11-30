const path = require('node:path');
const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.url().default('http://localhost:5173'),
  // Checked at startup by server.js: tests run without a database.
  MONGODB_URI: z.string().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // Lists variable names and problems only, never their values.
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
}

module.exports = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  clientUrl: parsed.data.CLIENT_URL,
  mongodbUri: parsed.data.MONGODB_URI,
};
