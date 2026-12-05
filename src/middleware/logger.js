import pinoHttp from 'pino-http';
import dotenv from 'dotenv';

dotenv.config();

const logger = pinoHttp({
  transport:
    process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty' }
      : undefined,
});

export default logger;
