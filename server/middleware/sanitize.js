/**
 * Removes dangerous keys from request payloads to block NoSQL operator
 * injection (for example { email: { $gt: '' } } or dotted paths).
 */
const clean = (value) => {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const result = {};
    Object.keys(value).forEach((key) => {
      if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor') return;
      result[key] = clean(value[key]);
    });
    return result;
  }
  return value;
};

const sanitizeRequest = (req, res, next) => {
  if (req.body) req.body = clean(req.body);
  if (req.params) req.params = clean(req.params);
  return next();
};

module.exports = { sanitizeRequest };
