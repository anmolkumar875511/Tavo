import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export const notFound = (req, _res, next) =>
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

const normalize = (err) => {
  if (err instanceof AppError) return err;
  if (err.code === 11000) return new AppError('Duplicate value', 409);
  if (err.name === 'CastError') return new AppError('Invalid id', 400);
  if (err.type === 'entity.parse.failed') return new AppError('Invalid JSON body', 400);
  return err;
};

export const errorHandler = (err, _req, res, _next) => {
  const error = normalize(err);
  const known = error instanceof AppError;
  if (!known) logger.error(error);

  res.status(known ? error.statusCode : 500).json({
    message: known ? error.message : 'Something went wrong on our side',
    ...(known && error.details && { details: error.details }),
    ...(!known && env.nodeEnv !== 'production' && { stack: error.stack }),
  });
};
