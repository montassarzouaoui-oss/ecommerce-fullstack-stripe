const express = require('express');
const webhookController = require('../controllers/webhook.controller');

const router = express.Router();

// The signature covers the exact bytes Stripe sent, so the body must stay unparsed.
router.post('/stripe', express.raw({ type: 'application/json' }), webhookController.stripe);

module.exports = router;
