import { ILogger, type LoggerOptions } from '../interfaces/logger.interface';
import { FileTransport } from '../transports/file-transport';

/**
 * Pino logger implementation
 * Provides high-performance JSON logging using Pino
 */
export class PinoLogger implements ILogger {
  private logger: any;
  private fileTransport?: FileTransport;

  constructor(options: LoggerOptions = {}) {
    try {
      // Dynamic import to avoid requiring pino as a direct dependency
      const pino = require('pino');

      // Check if file transport is enabled
      if (options.fileTransport) {
        this.fileTransport = new FileTransport(options.fileTransport);

        // Create multi-stream logger
        const streams: any[] = [];

        // Console stream (stdout)
        streams.push({
          level: options.level || 'info',
          stream: options.prettyPrint
            ? pino.transport({
                target: 'pino-pretty',
                options: {
                  colorize: true,
                  translateTime: 'HH:MM:ss Z',
                  ignore: 'pid,hostname',
                },
              })
            : process.stdout,
        });

        // File stream
        const fileStream = this.fileTransport.getStream();
        if (fileStream) {
          streams.push({
            level: options.level || 'info',
            stream: fileStream,
          });
        }

        // Create logger with multiple streams
        this.logger = pino(
          {
            level: options.level || 'info',
            formatters: {
              level: (label: string) => ({ level: label }),
            },
          },
          pino.multistream(streams)
        );
      } else {
        // Single stream logger (console only)
        this.logger = pino({
          level: options.level || 'info',
          transport: options.prettyPrint
            ? {
                target: 'pino-pretty',
                options: {
                  colorize: true,
                  translateTime: 'HH:MM:ss Z',
                  ignore: 'pid,hostname',
                },
              }
            : undefined,
        });
      }
    } catch {
      // Fallback to console if pino is not available
      console.warn(
        '[PinoLogger] Pino not found. Falling back to console logger. Install pino: bun add pino'
      );
      this.logger = this.createFallbackLogger();
    }
  }

  /**
   * Logs an informational message
   */
  info(message: string, ...meta: unknown[]): void {
    (this.logger as any).info({ meta }, message);
  }

  /**
   * Logs a warning message
   */
  warn(message: string, ...meta: unknown[]): void {
    (this.logger as any).warn({ meta }, message);
  }

  /**
   * Logs an error message
   */
  error(message: string, ...meta: unknown[]): void {
    (this.logger as any).error({ meta }, message);
  }

  /**
   * Logs a debug message
   */
  debug(message: string, ...meta: unknown[]): void {
    (this.logger as any).debug({ meta }, message);
  }

  /**
   * Close the logger and cleanup resources
   */
  close(): void {
    if (this.fileTransport) {
      this.fileTransport.close();
    }
  }

  /**
   * Creates a fallback console logger when Pino is not available
   */
  private createFallbackLogger() {
    return {
      info: (meta: unknown, message: string) =>
        console.info(`[INFO] ${message}`, meta),
      warn: (meta: unknown, message: string) =>
        console.warn(`[WARN] ${message}`, meta),
      error: (meta: unknown, message: string) =>
        console.error(`[ERROR] ${message}`, meta),
      debug: (meta: unknown, message: string) =>
        console.debug(`[DEBUG] ${message}`, meta),
    };
  }
}
