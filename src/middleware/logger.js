import pinoHttp from 'pino-http';
import dotenv from 'dotenv';

dotenv.config();

export const logger = pinoHttp({
  redact: {
    paths: ['req.headers.cookie', 'res.headers["set-cookie"]'],
    censor: '[Redacted]',
  },
  transport:
    process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty' }
      : undefined,
});
