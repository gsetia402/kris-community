import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'kris-dev-secret';

export interface AuthRequest extends Request {
  userId?: string;
}

export function createToken(payload: { userId: string; email: string }) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '365d' });
}

export function verifyToken(token: string) {
  return jwt.verify(token, JWT_SECRET) as { userId: string; email: string };
}

export function createOAuthStateToken(payload: { redirect: string; sessionId?: string }) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '10m' });
}

export function verifyOAuthStateToken(token: string) {
  return jwt.verify(token, JWT_SECRET) as { redirect: string; sessionId?: string };
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid authorization header' });
    return;
  }

  const token = header.slice(7);
  try {
    const decoded = verifyToken(token);
    req.userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function optionalAuthenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const decoded = verifyToken(header.slice(7));
      req.userId = decoded.userId;
    } catch {
      // invalid token ignored for optional auth
    }
  }
  next();
}
