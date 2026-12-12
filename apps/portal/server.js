'use strict';

require('dotenv').config({ path: require('node:path').resolve(__dirname, '../../.env') });
const express = require('express');
const path = require('node:path');
const { createOidcAuth } = require('../../shared/oidc-auth');

async function main() {
  const app = express();
  const port = Number(process.env.PORTAL_PORT || 3001);
  const baseUrl = process.env.PORTAL_URL || `http://localhost:${port}`;

  app.disable('x-powered-by');
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));
  app.use(express.json({ limit: '20kb' }));

  await createOidcAuth(app, {
    serviceName: 'INU Portal',
    clientId: process.env.KEYCLOAK_PORTAL_CLIENT_ID || 'inu-portal',
    clientSecret: process.env.KEYCLOAK_PORTAL_CLIENT_SECRET,
    issuerUrl: process.env.KEYCLOAK_ISSUER || 'http://localhost:8080/realms/inu-sso',
    baseUrl,
    sessionSecret: process.env.PORTAL_SESSION_SECRET,
    cookieName: 'inu.portal.sid',
  });

  app.get('/sso', (req, res) => {
    if (req.session?.user) return res.redirect('/');
    return res.redirect('/login');
  });

  app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
  app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

  app.listen(port, () => {
    console.log(`INU Portal is running at ${baseUrl}`);
  });
}

main().catch((error) => {
  console.error('[INU Portal] startup failed:', error);
  process.exit(1);
});
