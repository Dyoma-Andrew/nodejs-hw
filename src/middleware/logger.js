import pinoHttp from 'pino-http';
import dotenv from 'dotenv';

dotenv.config();

export const logger = pinoHttp({
  transport:
    process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty' }
      : undefined,
});
