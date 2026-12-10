const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'icb_token';

const signToken = (id, role) =>
  jwt.sign({ id: String(id), role }, process.env.JWT_SECRET || 'dev_secret_change_me', {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

const cookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true' || isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
};

const sendAuthCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, cookieOptions());
};

const clearAuthCookie = (res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
};

module.exports = { COOKIE_NAME, signToken, sendAuthCookie, clearAuthCookie };
