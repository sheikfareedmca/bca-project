const { validationResult } = require('express-validator');
const { ApiError } = require('../utils/helpers');

/** Collect express-validator errors into one readable response. */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((error) => ({ field: error.path, message: error.msg }));
  return next(new ApiError(422, errors[0].message, errors));
};

module.exports = { validate };
