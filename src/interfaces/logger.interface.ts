/**
 * Interface for logger implementations
 */
export interface ILogger {
  /**
   * Logs a general message (alias for info)
   * @param message The message to log
   * @param meta Additional metadata to include in the log
   */
  log?(message: string, ...meta: unknown[]): void;

  /**
   * Logs an informational message
   * @param message The message to log
   * @param meta Additional metadata to include in the log
   */
  info(message: string, ...meta: unknown[]): void;

  /**
   * Logs a warning message
   * @param message The message to log
   * @param meta Additional metadata to include in the log
   */
  warn(message: string, ...meta: unknown[]): void;

  /**
   * Logs an error message
   * @param message The message to log
   * @param meta Additional metadata to include in the log
   */
  error(message: string, ...meta: unknown[]): void;

  /**
   * Logs a debug message
   * @param message The message to log
   * @param meta Additional metadata to include in the log
   */
  debug(message: string, ...meta: unknown[]): void;

  /**
   * Logs a verbose/detailed message (optional, alias for debug)
   * @param message The message to log
   * @param meta Additional metadata to include in the log
   */
  verbose?(message: string, ...meta: unknown[]): void;

  /**
   * Logs a fatal error message (optional, alias for error)
   * @param message The message to log
   * @param meta Additional metadata to include in the log
   */
  fatal?(message: string, ...meta: unknown[]): void;
}

/**
 * Available logger types
 */
export type LoggerType = 'pino' | 'winston' | 'console';

/**
 * File rotation interval options
 */
export type RotationInterval = 'hourly' | 'daily';

/**
 * File transport configuration
 */
export interface FileTransportConfig {
  /**
   * Directory to store log files
   * @default './logs'
   */
  logDir: string;

  /**
   * Rotation interval for log files
   * @default 'hourly'
   */
  rotationInterval?: RotationInterval;

  /**
   * Maximum number of days to retain log files
   * @default 7
   */
  maxRetentionDays?: number;

  /**
   * Whether to compress old log files
   * @default true
   */
  compress?: boolean;

  /**
   * File name pattern (without timestamp)
   * @default 'app'
   */
  fileNamePattern?: string;
}

/**
 * Logger configuration options
 */
export interface LoggerOptions {
  /**
   * The type of logger to use
   * @default 'pino'
   */
  type?: LoggerType;

  /**
   * The minimum log level to output
   * @default 'info'
   */
  level?: string;

  /**
   * Whether to use pretty printing (formatted output)
   * @default false
   */
  prettyPrint?: boolean;

  /**
   * File transport configuration
   * When provided, logs will be written to files with automatic rotation
   */
  fileTransport?: FileTransportConfig;
}
