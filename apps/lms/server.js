'use strict';

require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const express = require('express');
const path = require('node:path');
const { createOidcAuth } = require('../../shared/oidc-auth');

async function main() {
  const app = express();
  const port = Number(process.env.LMS_PORT || 3002);
  const baseUrl = process.env.LMS_URL || `http://localhost:${port}`;

  app.disable('x-powered-by');
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));
  app.use(express.json({ limit: '20kb' }));

  await createOidcAuth(app, {
    serviceName: 'INU e-Learning',
    clientId: process.env.KEYCLOAK_LMS_CLIENT_ID || 'inu-lms',
    clientSecret: process.env.KEYCLOAK_LMS_CLIENT_SECRET,
    issuerUrl: process.env.KEYCLOAK_ISSUER || 'http://localhost:8080/realms/inu-sso',
    baseUrl,
    sessionSecret: process.env.LMS_SESSION_SECRET,
    cookieName: 'inu.lms.sid',
  });

  app.get('/sso', (req, res) => {
    if (req.session?.user) return res.redirect('/');
    return res.redirect('/login');
  });

  const publicDir = path.join(__dirname, 'public');

  // Only the login gate is public. The full LMS dashboard and its assets are
  // served after this service has completed its own OIDC login callback.
  app.get('/', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const page = req.session?.user ? 'index.html' : 'login.html';
    return res.sendFile(path.join(publicDir, page));
  });

  app.get('/index.html', (req, res) => res.redirect('/'));

  app.get('/style.css', (req, res) => {
    if (!req.session?.user) return res.status(404).end();
    res.set('Cache-Control', 'private, no-store');
    return res.sendFile(path.join(publicDir, 'style.css'));
  });

  app.get('/app.js', (req, res) => {
    if (!req.session?.user) return res.status(404).end();
    res.set('Cache-Control', 'private, no-store');
    return res.sendFile(path.join(publicDir, 'app.js'));
  });

  app.listen(port, () => {
    console.log(`INU e-Learning is running at ${baseUrl}`);
  });
}

main().catch((error) => {
  console.error('[INU e-Learning] startup failed:', error);
  process.exit(1);
});
