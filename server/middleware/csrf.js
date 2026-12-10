const { ApiError } = require('../utils/helpers');

/**
 * Basic CSRF protection for cookie authenticated mutating requests:
 * the browser must send an Origin/Referer that matches an allowed client.
 */
const allowedOrigins = () => {
  const raw = process.env.CLIENT_URLS || process.env.CLIENT_URL || 'http://localhost:5173';
  return raw
    .split(',')
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean);
};

const verifyOrigin = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const origin = req.headers.origin || req.headers.referer;
  if (!origin) {
    // Non-browser clients (curl, Postman, server-to-server) do not send Origin.
    return next();
  }

  const normalised = origin.replace(/\/$/, '');
  const isAllowed = allowedOrigins().some((allowed) => normalised === allowed || normalised.startsWith(`${allowed}/`));

  if (!isAllowed) return next(new ApiError(403, 'Request blocked: untrusted origin.'));
  return next();
};

module.exports = { verifyOrigin };
