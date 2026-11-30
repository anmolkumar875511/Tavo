import { AppError } from '../utils/AppError.js';

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || 'body';
      details[key] ??= issue.message;
    }
    return next(new AppError('Please check the highlighted fields', 400, details));
  }
  req.body = result.data;
  next();
};
