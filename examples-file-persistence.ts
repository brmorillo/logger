import { LogService } from './src';
import { join } from 'path';

// Example 1: Simple console logging (development)
console.log('=== Example 1: Simple Console Logging ===\n');
const devLogger = LogService.getInstance({
  type: 'pino',
  level: 'debug',
  prettyPrint: true,
});

devLogger.info('Application started');
devLogger.debug('Debug information', { userId: 123 });
devLogger.warn('Warning: High memory usage');
devLogger.error('Error occurred', { error: 'Connection timeout' });

// Example 2: Production with file persistence
console.log('\n=== Example 2: Production with File Persistence ===\n');
const prodLogger = LogService.getInstance({
  type: 'pino',
  level: 'info',
  prettyPrint: false,
  fileTransport: {
    logDir: join(process.cwd(), 'logs'),
    rotationInterval: 'hourly',
    maxRetentionDays: 7,
    compress: true,
    fileNamePattern: 'example-app',
  },
});

prodLogger.info('Production logger initialized');
prodLogger.info('User logged in', { userId: '12345', ip: '192.168.1.1' });
prodLogger.warn('API rate limit approaching', { remaining: 10 });
prodLogger.error('Payment processing failed', {
  orderId: 'ORD-001',
  amount: 99.99,
  reason: 'Insufficient funds',
});

console.log('\nLogs are being written to:');
console.log('  - Console (stdout)');
console.log(`  - ${join(process.cwd(), 'logs')}/example-app-YYYY-MM-DD-HH.log`);

// Example 3: Environment-based configuration
console.log('\n=== Example 3: Environment-Based Configuration ===\n');
const isProd = process.env.NODE_ENV === 'production';

const envLogger = LogService.getInstance({
  type: 'pino',
  level: process.env.LOG_LEVEL || 'info',
  prettyPrint: !isProd,
  fileTransport: isProd
    ? {
        logDir: join(process.cwd(), 'logs'),
        rotationInterval: 'hourly',
        maxRetentionDays: 7,
        compress: true,
      }
    : undefined,
});

envLogger.info('Environment-based logger configured', {
  environment: process.env.NODE_ENV || 'development',
  fileLogging: !!isProd,
});

// Example 4: Daily rotation (instead of hourly)
console.log('\n=== Example 4: Daily Rotation ===\n');
const dailyLogger = LogService.getInstance({
  type: 'pino',
  level: 'info',
  prettyPrint: false,
  fileTransport: {
    logDir: join(process.cwd(), 'logs'),
    rotationInterval: 'daily', // One file per day
    maxRetentionDays: 30, // Keep for 30 days
    compress: true,
    fileNamePattern: 'daily-app',
  },
});

dailyLogger.info('Daily rotation logger initialized');
console.log('Logs will rotate once per day: daily-app-YYYY-MM-DD.log');

// Wait a bit to ensure logs are written
setTimeout(() => {
  console.log(
    '\n✅ Examples completed! Check the ./logs directory for output files.'
  );
  process.exit(0);
}, 500);
