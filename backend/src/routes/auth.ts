import { Router, type Request } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { createToken, createOAuthStateToken, verifyOAuthStateToken } from '../lib/auth';
import { asyncHandler } from '../lib/asyncHandler';
import { registerSchema, loginSchema } from '../lib/validation';
import { omitPassword, slugify } from '../lib/api';

const router = Router();

const oauthSessionStore = new Map<string, { token?: string; error?: string; expiresAt: number }>();

function storeOAuthSessionResult(sessionId: string | undefined, result: { token?: string; error?: string }) {
  if (!sessionId) return;
  const now = Date.now();
  for (const [key, val] of oauthSessionStore.entries()) {
    if (val.expiresAt < now) oauthSessionStore.delete(key);
  }
  oauthSessionStore.set(sessionId, { ...result, expiresAt: now + 5 * 60 * 1000 });
}

function getGoogleCallbackUrl(req: Request) {
  if (process.env.API_PUBLIC_URL) {
    return `${process.env.API_PUBLIC_URL.replace(/\/$/, '')}/auth/google/callback`;
  }
  const proto = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
  const host = req.get('x-forwarded-host') || req.get('host');
  return `${proto}://${host}/auth/google/callback`;
}

function isAllowedRedirect(url: string) {
  return (
    url.startsWith('exp://') ||
    url.startsWith('exps://') ||
    url.startsWith('kris://') ||
    url.startsWith('http://localhost') ||
    url.startsWith('http://127.0.0.1') ||
    url.startsWith('https://')
  );
}

function appendQuery(baseUrl: string, key: string, value: string) {
  const sep = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${sep}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toAndroidExpoIntentUrl(targetUrl: string): string | null {
  const match = targetUrl.match(/^(exps?):\/\/(.*)$/i);
  if (!match) return null;
  const scheme = match[1].toLowerCase();
  const rest = match[2];
  return `intent://${rest}#Intent;scheme=${scheme};package=host.exp.exponent;end`;
}

function sendOAuthRedirect(req: Request, res: any, targetUrl: string) {
  if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
    res.redirect(targetUrl);
    return;
  }

  const ua = (req.get('user-agent') || '').toLowerCase();
  const isAndroid = ua.includes('android');
  const androidIntent = isAndroid ? toAndroidExpoIntentUrl(targetUrl) : null;

  if (!isAndroid) {
    res.redirect(targetUrl);
    return;
  }

  const primaryUrl = androidIntent || targetUrl;
  const safeHref = escapeHtml(primaryUrl);
  const safeFallbackHref = escapeHtml(targetUrl);
  const jsUrl = JSON.stringify(primaryUrl);
  res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline';");
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Returning to KRIS...</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
      .card { background: #fff; padding: 28px 24px; border-radius: 16px; box-shadow: 0 4px 20px rgba(15,23,42,0.08); text-align: center; max-width: 320px; width: 90%; }
      h2 { margin: 0 0 8px; font-size: 20px; }
      p { margin: 0 0 20px; font-size: 14px; color: #475569; }
      a.btn { display: inline-block; background: #2563eb; color: #fff; text-decoration: none; font-weight: 600; padding: 14px 22px; border-radius: 12px; font-size: 15px; }
      .sub { margin-top: 14px; font-size: 12px; color: #64748b; }
    </style>
  </head>
  <body>
    <div class="card">
      <h2>Signed in!</h2>
      <p>Returning to the KRIS app...</p>
      <a class="btn" href="${safeHref}">Open KRIS App</a>
      <div class="sub"><a href="${safeFallbackHref}" style="color:#64748b;">Or tap here / close tab to return</a></div>
    </div>
    <script>
      window.location.replace(${jsUrl});
    </script>
  </body>
</html>`);
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const body = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }

    const passwordHash = await bcrypt.hash(body.password, 10);

    const interests = body.interests || [];
    const interestTags = await Promise.all(
      interests.map(async (name) => {
        const slug = slugify(name);
        return prisma.tag.upsert({
          where: { slug },
          update: {},
          create: { name: name.trim(), slug, icon: null },
        });
      })
    );

    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash,
        name: body.name,
        city: body.city,
        latitude: body.latitude,
        longitude: body.longitude,
        interests: {
          create: interestTags.map((tag) => ({ tagId: tag.id })),
        },
      },
      include: { interests: { include: { tag: { include: { category: true } } } } },
    });

    const token = createToken({ userId: user.id, email: user.email });
    res.status(201).json({ user: omitPassword(user), token });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const body = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = createToken({ userId: user.id, email: user.email });
    res.json({ user: omitPassword(user), token });
  })
);

router.get(
  '/google/session/:sessionId',
  asyncHandler(async (req, res) => {
    const rawId = req.params.sessionId;
    const sessionId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!sessionId || sessionId.length < 12) {
      res.status(400).json({ error: 'Invalid sessionId' });
      return;
    }

    const entry = oauthSessionStore.get(sessionId);
    if (!entry) {
      res.json({ status: 'pending' });
      return;
    }

    oauthSessionStore.delete(sessionId);
    if (entry.expiresAt < Date.now()) {
      res.json({ status: 'expired' });
      return;
    }

    if (entry.error) {
      res.json({ status: 'error', error: entry.error });
      return;
    }

    res.json({ status: 'complete', token: entry.token });
  })
);

router.get(
  '/google/start',
  asyncHandler(async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirect = typeof req.query.redirect === 'string' ? req.query.redirect : '';
    const sessionId = typeof req.query.sessionId === 'string' && req.query.sessionId.length >= 12
      ? req.query.sessionId
      : undefined;

    if (!clientId || !clientSecret) {
      storeOAuthSessionResult(sessionId, { error: 'Google Sign-In is not configured on the server yet' });
      if (redirect && isAllowedRedirect(redirect)) {
        res.redirect(appendQuery(redirect, 'google_error', 'Google Sign-In is not configured on the server yet'));
        return;
      }
      res.status(503).json({ error: 'Google Sign-In is not configured on the server yet' });
      return;
    }

    if (!redirect || !isAllowedRedirect(redirect)) {
      res.status(400).json({ error: 'Invalid redirect URL' });
      return;
    }

    const state = createOAuthStateToken({ redirect, sessionId });
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getGoogleCallbackUrl(req),
      response_type: 'code',
      scope: 'openid email profile',
      prompt: 'select_account',
      state,
    });

    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  })
);

router.get(
  '/google/callback',
  asyncHandler(async (req, res) => {
    const stateParam = typeof req.query.state === 'string' ? req.query.state : '';
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

    let redirect = '';
    let sessionId: string | undefined;
    try {
      const decoded = verifyOAuthStateToken(stateParam);
      redirect = decoded.redirect;
      sessionId = decoded.sessionId;
    } catch {
      res.status(400).send('Invalid or expired OAuth state. Please try signing in again.');
      return;
    }

    if (!isAllowedRedirect(redirect)) {
      res.status(400).send('Invalid redirect URL.');
      return;
    }

    if (oauthError || !code) {
      const errMsg = oauthError || 'Sign-in cancelled';
      storeOAuthSessionResult(sessionId, { error: errMsg });
      sendOAuthRedirect(req, res, appendQuery(redirect, 'google_error', errMsg));
      return;
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      storeOAuthSessionResult(sessionId, { error: 'Google Sign-In is not configured' });
      sendOAuthRedirect(req, res, appendQuery(redirect, 'google_error', 'Google Sign-In is not configured'));
      return;
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: getGoogleCallbackUrl(req),
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      storeOAuthSessionResult(sessionId, { error: 'Failed to exchange Google auth code' });
      sendOAuthRedirect(req, res, appendQuery(redirect, 'google_error', 'Failed to exchange Google auth code'));
      return;
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      storeOAuthSessionResult(sessionId, { error: 'Missing Google access token' });
      sendOAuthRedirect(req, res, appendQuery(redirect, 'google_error', 'Missing Google access token'));
      return;
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      storeOAuthSessionResult(sessionId, { error: 'Failed to load Google profile' });
      sendOAuthRedirect(req, res, appendQuery(redirect, 'google_error', 'Failed to load Google profile'));
      return;
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
    };

    const email = profile.email?.trim().toLowerCase();
    if (!email) {
      storeOAuthSessionResult(sessionId, { error: 'Google account has no email address' });
      sendOAuthRedirect(req, res, appendQuery(redirect, 'google_error', 'Google account has no email address'));
      return;
    }

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: profile.name?.trim() || email.split('@')[0],
          avatarUrl: profile.picture || null,
        },
      });
    } else if (!user.avatarUrl && profile.picture) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { avatarUrl: profile.picture },
      });
    }

    const token = createToken({ userId: user.id, email: user.email });
    storeOAuthSessionResult(sessionId, { token });
    sendOAuthRedirect(req, res, appendQuery(redirect, 'token', token));
  })
);

export default router;
