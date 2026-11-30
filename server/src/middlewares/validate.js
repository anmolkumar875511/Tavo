import { AppError } from '../utils/AppError.js';

export const validate =
  (schema, source = 'body') =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || source;
        details[key] ??= issue.message;
      }
      return next(new AppError('Please check the highlighted fields', 400, details));
    }
    req[source] = result.data;
    next();
  };
