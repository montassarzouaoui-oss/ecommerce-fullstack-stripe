const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const errorHandler = require('./middleware/error-handler');
const routeNotFound = require('./middleware/not-found');
const routes = require('./routes');
const webhookRoutes = require('./routes/webhook.routes');

const app = express();

// Render sits in front of the API: take the visitor's address from its header.
if (env.nodeEnv === 'production') app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: env.clientUrl }));
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}
// Mounted before express.json(): the Stripe webhook needs the raw body.
app.use('/api/webhooks', webhookRoutes);
app.use(express.json());

app.use('/api', routes);

// Order matters: unknown routes first, then every error ends up in the handler.
app.use(routeNotFound);
app.use(errorHandler);

module.exports = app;
