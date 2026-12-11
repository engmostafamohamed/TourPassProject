import { Injectable, type LoggerService, type LogLevel } from '@nestjs/common';
import { pino, type Logger as Pino } from 'pino';

import { pinoOptions } from './pino.config.js';

/**
 * Nest's logger, writing through pino.
 *
 * Registering this means every line Nest itself writes — the routes it mapped, a module that
 * failed to start, an unhandled rejection — goes through the same redaction and comes out in the
 * same shape as ours. A logger that only covers the code we wrote leaves the framework's own
 * failures in a different format, and those are the ones that matter at three in the morning.
 *
 * Nest's `context` (the class name it was constructed with) becomes a field rather than a prefix,
 * so logs can be filtered by it.
 */
@Injectable()
export class PinoLogger implements LoggerService {
  private readonly pino: Pino;

  constructor(options: { level: string; pretty: boolean }) {
    this.pino = pino(pinoOptions(options));
  }

  log(message: unknown, context?: unknown): void {
    this.write('info', message, context);
  }

  warn(message: unknown, context?: unknown): void {
    this.write('warn', message, context);
  }

  debug(message: unknown, context?: unknown): void {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context?: unknown): void {
    this.write('trace', message, context);
  }

  /**
   * Nest calls this as `error(message, stack, context)`. The stack is a separate argument and is
   * kept as its own field: a stack folded into the message is a wall of text in a log viewer.
   */
  error(message: unknown, stack?: unknown, context?: unknown): void {
    this.pino.error(
      { context: asText(context), stack: typeof stack === 'string' ? stack : undefined },
      asText(message),
    );
  }

  fatal(message: unknown, context?: unknown): void {
    this.write('fatal', message, context);
  }

  /** Nest asks before it calls, so a level turned off costs nothing to leave in the code. */
  isLevelEnabled(level: LogLevel): boolean {
    return this.pino.isLevelEnabled(NEST_TO_PINO[level]);
  }

  /** Flushes anything buffered. Called on shutdown, so a crash does not lose its own last line. */
  flush(): void {
    this.pino.flush();
  }

  private write(
    level: 'info' | 'warn' | 'debug' | 'trace' | 'fatal',
    message: unknown,
    context?: unknown,
  ): void {
    this.pino[level]({ context: asText(context) }, asText(message));
  }
}

const NEST_TO_PINO: Record<LogLevel, pino.Level> = {
  log: 'info',
  error: 'error',
  warn: 'warn',
  debug: 'debug',
  verbose: 'trace',
  fatal: 'fatal',
};

/** Nest passes whatever the caller passed, which is not always a string. */
function asText(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  return typeof value === 'string' ? value : JSON.stringify(value);
}
