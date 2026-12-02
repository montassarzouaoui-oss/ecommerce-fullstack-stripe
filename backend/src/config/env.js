const path = require('node:path');
const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const testModeOnly = z
  .string()
  .refine((key) => !key.includes('_live_'), 'live Stripe keys are forbidden in this project')
  .optional();

/** An empty value or an untouched "<placeholder>" counts as not set. */
const optionalSetting = (rule) =>
  z.preprocess((value) => (!value || value.startsWith('<') ? undefined : value), rule.optional());

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  // Compared with the browser's Origin header, which never ends with a slash.
  CLIENT_URL: z
    .url()
    .default('http://localhost:5173')
    .transform((url) => url.replace(/\/+$/, '')),
  // Required at startup by server.js. Optional here: tests set only what they use.
  MONGODB_URI: z.string().optional(),
  STRIPE_SECRET_KEY: testModeOnly,
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  // Optional features: without them, the shop works for guests only.
  JWT_SECRET: optionalSetting(z.string().min(32, 'use at least 32 random characters')),
  GOOGLE_CLIENT_ID: optionalSetting(z.string()),
  // The back office of this demonstration. The defaults are public on purpose (the
  // sign-in form is filled in with them): set ADMIN_PASSWORD to close the door.
  ADMIN_USERNAME: optionalSetting(z.string()),
  ADMIN_PASSWORD: optionalSetting(z.string().min(8, 'use at least 8 characters')),
  // Order e-mails through Brevo. Optional: without them, none is sent.
  BREVO_API_KEY: optionalSetting(z.string()),
  EMAIL_FROM: optionalSetting(z.email()),
  // Set by Render on every deployment.
  RENDER_GIT_COMMIT: z.string().optional(),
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
  stripeSecretKey: parsed.data.STRIPE_SECRET_KEY,
  stripeWebhookSecret: parsed.data.STRIPE_WEBHOOK_SECRET,
  jwtSecret: parsed.data.JWT_SECRET,
  googleClientId: parsed.data.GOOGLE_CLIENT_ID,
  commit: parsed.data.RENDER_GIT_COMMIT,
  brevoApiKey: parsed.data.BREVO_API_KEY,
  emailFrom: parsed.data.EMAIL_FROM,
  adminUsername: parsed.data.ADMIN_USERNAME ?? 'admin',
  adminPassword: parsed.data.ADMIN_PASSWORD ?? 'admin-demo-2026',
};
