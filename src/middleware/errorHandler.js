import { HttpError } from 'http-errors';

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const status = err instanceof HttpError ? err.statusCode : 500;
  res.status(status).json({ message: err.message });
};

export { errorHandler };
