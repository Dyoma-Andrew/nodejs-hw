import pinoHttp from 'pino-http';

const logger = pinoHttp({
  transport:
    process.env.NODE_ENV !== 'production'
      ? { target: 'pino-pretty' }
      : undefined,
});

export default logger;
