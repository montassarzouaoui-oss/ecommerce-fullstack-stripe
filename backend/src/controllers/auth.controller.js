const env = require('../config/env');
const authService = require('../services/auth.service');
const { presentUser } = require('../utils/presenters');

/** Tells the frontend which sign-in methods exist. The Google client id is public. */
function config(req, res) {
  const enabled = Boolean(env.jwtSecret);
  res.json({ enabled, googleClientId: (enabled && env.googleClientId) || null });
}

async function register(req, res) {
  res.status(201).json(await authService.register(req.validated.body));
}

async function login(req, res) {
  res.json(await authService.login(req.validated.body));
}

async function google(req, res) {
  res.json(await authService.loginWithGoogle(req.validated.body));
}

function me(req, res) {
  res.json(presentUser(req.user));
}

module.exports = { config, register, login, google, me };
