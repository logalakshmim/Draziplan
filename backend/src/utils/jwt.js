import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'darziplan_token';

/**
 * Sign a JWT token containing user id and role.
 */
export function generateToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

/**
 * Verify a JWT token and return its decoded payload.
 */
export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

/**
 * Attach JWT as an HTTP-only cookie to prevent XSS token theft.
 */
export function setTokenCookie(res, token) {
  const isProduction = env.nodeEnv === 'production';
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  });
}

/**
 * Clear the HTTP-only JWT cookie on logout.
 */
export function clearTokenCookie(res) {
  const isProduction = env.nodeEnv === 'production';
  res.cookie(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    expires: new Date(0),
    path: '/',
  });
}
