import { ApiError } from '../utils/ApiError.js';

/**
 * Validate req.body using a Zod schema.
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const formatted = result.error.errors.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));
      return next(new ApiError(400, formatted[0]?.message || 'Validation error', formatted));
    }
    req.body = result.data;
    return next();
  };
}
