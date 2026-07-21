/* eslint-disable no-console */
type LogMeta = Record<string, unknown>;

function timestamp(): string {
  return new Date().toISOString();
}

function format(level: string, message: string, meta?: LogMeta): string {
  const base = `[${timestamp()}] [${level}] ${message}`;
  return meta ? `${base} ${JSON.stringify(meta)}` : base;
}

export const logger = {
  info(message: string, meta?: LogMeta): void {
    console.log(format('INFO', message, meta));
  },
  warn(message: string, meta?: LogMeta): void {
    console.warn(format('WARN', message, meta));
  },
  error(message: string, meta?: LogMeta): void {
    console.error(format('ERROR', message, meta));
  },
  /** Verbose, developer-facing logging — silenced in production to avoid noise. */
  debug(message: string, meta?: LogMeta): void {
    if (process.env.NODE_ENV !== 'production') {
      console.log(format('DEBUG', message, meta));
    }
  },
};
