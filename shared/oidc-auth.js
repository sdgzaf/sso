'use strict';

const crypto = require('node:crypto');
const session = require('express-session');
const { Issuer } = require('openid-client');

function randomToken(bytes = 32) {
  // 32 random bytes = 256 bits of entropy; base64url is URL-safe.
  return crypto.randomBytes(bytes).toString('base64url');
}

function createPkcePair() {
  // PKCE S256: code_challenge = BASE64URL(SHA256(code_verifier))
  const codeVerifier = randomToken(32);
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier, 'ascii')
    .digest('base64url');
  return { codeVerifier, codeChallenge };
}

function constantTimeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const a = Buffer.from(left, 'utf8');
  const b = Buffer.from(right, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    if (!req.session) return resolve();
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ authenticated: false, loginUrl: '/login' });
  }
  next();
}

async function createOidcAuth(app, options) {
  const {
    serviceName,
    clientId,
    clientSecret,
    issuerUrl,
    baseUrl,
    sessionSecret,
    cookieName,
  } = options;

  if (!clientId || !clientSecret || !issuerUrl || !sessionSecret) {
    throw new Error(`${serviceName}: OIDC 환경 변수가 누락되었습니다. .env 파일을 확인하세요.`);
  }

  app.use(session({
    name: cookieName,
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: 1000 * 60 * 60 * 4,
      path: '/',
    },
  }));

  const issuer = await Issuer.discover(issuerUrl);
  const client = new issuer.Client({
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uris: [`${baseUrl}/oidc/callback`],
    response_types: ['code'],
    token_endpoint_auth_method: 'client_secret_post',
  });

  app.get('/login', (req, res) => {
    const { codeVerifier, codeChallenge } = createPkcePair();
    const state = randomToken(32);
    const nonce = randomToken(32);

    req.session.oidcTransaction = {
      state,
      nonce,
      codeVerifier,
      createdAt: Date.now(),
    };

    const authorizationUrl = client.authorizationUrl({
      scope: 'openid profile email',
      response_type: 'code',
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    req.session.save((error) => {
      if (error) return res.status(500).send('로그인 세션을 저장하지 못했습니다.');
      res.redirect(authorizationUrl);
    });
  });

  app.get('/oidc/callback', async (req, res) => {
    try {
      const transaction = req.session?.oidcTransaction;
      const returnedState = typeof req.query.state === 'string' ? req.query.state : '';

      // OAuth 2.0 state binds this callback to the browser's login request (CSRF defense).
      if (!transaction || Date.now() - transaction.createdAt > 5 * 60 * 1000 ||
          !constantTimeEqual(transaction.state, returnedState)) {
        return res.status(400).send('인증 state 검증에 실패했습니다. 다시 로그인해 주세요.');
      }

      const params = client.callbackParams(req);
      const tokenSet = await client.callback(`${baseUrl}/oidc/callback`, params, {
        state: transaction.state,
        nonce: transaction.nonce,
        code_verifier: transaction.codeVerifier,
      });

      const claims = tokenSet.claims();
      // Regenerate the local session after authentication to reduce session-fixation risk.
      await regenerateSession(req);
      req.session.user = {
        sub: claims.sub,
        username: claims.preferred_username || claims.name || 'INU Student',
        name: claims.name || claims.preferred_username || 'INU Student',
        email: claims.email || '',
        roles: claims.realm_access?.roles || [],
      };
      req.session.keycloakSub = claims.sub;
      req.session.keycloakSid = claims.sid || null;
      req.session.idToken = tokenSet.id_token;
      req.session.authenticatedAt = new Date().toISOString();
      await saveSession(req);
      res.redirect('/');
    } catch (error) {
      console.error(`[${serviceName}] OIDC callback failed:`, error.message);
      res.status(400).send('로그인 처리에 실패했습니다. Keycloak 설정과 Redirect URI를 확인해 주세요.');
    }
  });

  app.get('/api/me', (req, res) => {
    if (!req.session?.user) {
      return res.status(401).json({ authenticated: false, service: serviceName });
    }
    res.json({
      authenticated: true,
      service: serviceName,
      user: req.session.user,
      authenticatedAt: req.session.authenticatedAt,
      keycloakSidPresent: Boolean(req.session.keycloakSid),
    });
  });

  app.get('/api/secure-data', requireLogin, (req, res) => {
    res.json({
      ok: true,
      message: `${serviceName}의 보호된 API에 접근했습니다.`,
      subject: req.session.user.sub,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/logout', async (req, res) => {
    try {
      const idToken = req.session?.idToken;
      const logoutState = randomToken(32);
      await regenerateSession(req);
      req.session.pendingLogoutState = logoutState;
      await saveSession(req);

      if (!idToken) return res.redirect('/logout/callback?state=' + encodeURIComponent(logoutState));

      const endSessionUrl = client.endSessionUrl({
        id_token_hint: idToken,
        post_logout_redirect_uri: `${baseUrl}/logout/callback`,
        state: logoutState,
      });
      res.redirect(endSessionUrl);
    } catch (error) {
      console.error(`[${serviceName}] logout failed:`, error.message);
      res.redirect('/');
    }
  });

  app.get('/logout/callback', (req, res) => {
    const expected = req.session?.pendingLogoutState;
    const received = typeof req.query.state === 'string' ? req.query.state : '';
    if (!expected || !constantTimeEqual(expected, received)) {
      return res.status(400).send('로그아웃 state 검증에 실패했습니다.');
    }
    req.session.pendingLogoutState = null;
    req.session.save((error) => {
      if (error) return res.status(500).send('로그아웃 완료 상태를 저장하지 못했습니다.');
      res.redirect('/?signedOut=1');
    });
  });

  app.get('/health', (req, res) => {
    res.json({ ok: true, service: serviceName, issuer: issuer.metadata.issuer, clientId });
  });

  return { issuer, client };
}

module.exports = { createOidcAuth, createPkcePair, randomToken, constantTimeEqual };
