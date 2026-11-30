const cors = require('cors');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const errorHandler = require('./middleware/error-handler');
const routeNotFound = require('./middleware/not-found');
const routes = require('./routes');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.clientUrl }));
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}
// The Stripe webhook (Phase 4) must be mounted above this line: it needs the raw body.
app.use(express.json());

app.use('/api', routes);

// Order matters: unknown routes first, then every error ends up in the handler.
app.use(routeNotFound);
app.use(errorHandler);

module.exports = app;
