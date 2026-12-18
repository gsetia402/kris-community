import { Router, type Request } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { createToken, createOAuthStateToken, verifyOAuthStateToken } from '../lib/auth';
import { asyncHandler } from '../lib/asyncHandler';
import { registerSchema, loginSchema } from '../lib/validation';
import { omitPassword, slugify } from '../lib/api';

const router = Router();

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

function sendOAuthRedirect(res: any, targetUrl: string) {
  if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
    res.redirect(targetUrl);
    return;
  }

  const safeHref = escapeHtml(targetUrl);
  const jsUrl = JSON.stringify(targetUrl);
  res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline';");
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="refresh" content="0;url=${safeHref}" />
    <title>Returning to KRIS...</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f8fafc; color: #0f172a; }
      .card { background: #fff; padding: 28px 24px; border-radius: 16px; box-shadow: 0 4px 20px rgba(15,23,42,0.08); text-align: center; max-width: 320px; width: 90%; }
      h2 { margin: 0 0 8px; font-size: 20px; }
      p { margin: 0 0 20px; font-size: 14px; color: #475569; }
      a.btn { display: inline-block; background: #2563eb; color: #fff; text-decoration: none; font-weight: 600; padding: 14px 22px; border-radius: 12px; font-size: 15px; }
    </style>
  </head>
  <body>
    <div class="card">
      <h2>Signed in!</h2>
      <p>Returning to the KRIS app...</p>
      <a class="btn" href="${safeHref}">Open KRIS App</a>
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
  '/google/start',
  asyncHandler(async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirect = typeof req.query.redirect === 'string' ? req.query.redirect : '';

    if (!clientId || !clientSecret) {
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

    const state = createOAuthStateToken({ redirect });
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
    try {
      const decoded = verifyOAuthStateToken(stateParam);
      redirect = decoded.redirect;
    } catch {
      res.status(400).send('Invalid or expired OAuth state. Please try signing in again.');
      return;
    }

    if (!isAllowedRedirect(redirect)) {
      res.status(400).send('Invalid redirect URL.');
      return;
    }

    if (oauthError || !code) {
      sendOAuthRedirect(res, appendQuery(redirect, 'google_error', oauthError || 'Sign-in cancelled'));
      return;
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      sendOAuthRedirect(res, appendQuery(redirect, 'google_error', 'Google Sign-In is not configured'));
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
      sendOAuthRedirect(res, appendQuery(redirect, 'google_error', 'Failed to exchange Google auth code'));
      return;
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      sendOAuthRedirect(res, appendQuery(redirect, 'google_error', 'Missing Google access token'));
      return;
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!profileRes.ok) {
      sendOAuthRedirect(res, appendQuery(redirect, 'google_error', 'Failed to load Google profile'));
      return;
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      name?: string;
      picture?: string;
    };

    const email = profile.email?.trim().toLowerCase();
    if (!email) {
      sendOAuthRedirect(res, appendQuery(redirect, 'google_error', 'Google account has no email address'));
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
    sendOAuthRedirect(res, appendQuery(redirect, 'token', token));
  })
);

export default router;
