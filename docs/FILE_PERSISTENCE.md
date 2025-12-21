# 📁 File Persistence Guide

This guide explains how to use the file persistence feature in `@brmorillo/logger`.

## Overview

The file persistence feature allows you to automatically save logs to files with:

- ✅ Automatic rotation (hourly or daily)
- ✅ Automatic compression of old logs
- ✅ Automatic cleanup based on retention policy
- ✅ Simultaneous console and file output
- ✅ Zero configuration required (sensible defaults)

## Quick Start

```typescript
import { LogService } from '@brmorillo/logger';
import { join } from 'path';

const logger = LogService.getInstance({
  type: 'pino',
  level: 'info',
  fileTransport: {
    logDir: join(process.cwd(), 'logs'),
  },
});

logger.info('This will be written to both console and file!');
```

## Configuration Options

### Full Configuration

```typescript
const logger = LogService.getInstance({
  type: 'pino',
  level: 'info',
  prettyPrint: false,
  fileTransport: {
    logDir: './logs',                  // Required: where to store logs
    rotationInterval: 'hourly',        // Optional: 'hourly' | 'daily' (default: 'hourly')
    maxRetentionDays: 7,               // Optional: days to keep logs (default: 7)
    compress: true,                    // Optional: compress old logs (default: true)
    fileNamePattern: 'app',            // Optional: file prefix (default: 'app')
  },
});
```

### Minimal Configuration

```typescript
// Uses all defaults: hourly rotation, 7-day retention, compression enabled
const logger = LogService.getInstance({
  type: 'pino',
  fileTransport: {
    logDir: './logs',
  },
});
```

## Rotation Intervals

### Hourly Rotation (Default)

One file per hour, ideal for high-traffic applications:

```typescript
fileTransport: {
  logDir: './logs',
  rotationInterval: 'hourly',
}
```

**File naming**: `app-2025-12-21-14.log` (year-month-day-hour)

### Daily Rotation

One file per day, ideal for lower-traffic applications:

```typescript
fileTransport: {
  logDir: './logs',
  rotationInterval: 'daily',
}
```

**File naming**: `app-2025-12-21.log` (year-month-day)

## File Structure

### Hourly Rotation

```
logs/
├── app-2025-12-21-14.log       # Current hour (active, uncompressed)
├── app-2025-12-21-13.log.gz    # Previous hour (compressed)
├── app-2025-12-21-12.log.gz
└── app-2025-12-21-11.log.gz
```

### Daily Rotation

```
logs/
├── app-2025-12-21.log          # Today (active, uncompressed)
├── app-2025-12-20.log.gz       # Yesterday (compressed)
├── app-2025-12-19.log.gz
└── app-2025-12-18.log.gz
```

## Compression

Old log files are automatically compressed using gzip:

- **When**: After rotation (e.g., when moving to the next hour/day)
- **Format**: Original `.log` → compressed `.log.gz`
- **Savings**: Typically 80-90% space reduction
- **Disable**: Set `compress: false` if needed

## Cleanup

Old logs are automatically deleted based on retention policy:

- **When**: During rotation check (every minute)
- **Policy**: Delete files older than `maxRetentionDays`
- **Default**: 7 days
- **Example**: Keep 30 days of logs:

```typescript
fileTransport: {
  logDir: './logs',
  maxRetentionDays: 30,
}
```

## Production Example

Typical production setup with environment-based configuration:

```typescript
import { LogService } from '@brmorillo/logger';
import { join } from 'path';

const isProd = process.env.NODE_ENV === 'production';

const logger = LogService.getInstance({
  type: 'pino',
  level: process.env.LOG_LEVEL || 'info',
  prettyPrint: !isProd, // Pretty print only in development
  fileTransport: isProd
    ? {
        logDir: join(process.cwd(), 'logs'),
        rotationInterval: 'hourly',
        maxRetentionDays: 7,
        compress: true,
        fileNamePattern: 'my-app',
      }
    : undefined, // No file logging in development
});

logger.info('Application started', {
  environment: process.env.NODE_ENV,
  version: '1.0.0',
});
```

## Upload to Cloud Storage

Create a script to periodically upload compressed logs to S3, GCS, or Azure:

```typescript
// scripts/upload-logs.ts
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { readdir, readFile, unlink } from 'fs/promises';
import { join } from 'path';

const s3 = new S3Client({ region: 'us-east-1' });
const LOG_DIR = join(process.cwd(), 'logs');

async function uploadLogs() {
  const files = await readdir(LOG_DIR);

  for (const file of files) {
    if (file.endsWith('.log.gz')) {
      const content = await readFile(join(LOG_DIR, file));

      await s3.send(
        new PutObjectCommand({
          Bucket: 'my-app-logs',
          Key: `logs/${file}`,
          Body: content,
        })
      );

      // Delete after successful upload
      await unlink(join(LOG_DIR, file));
      console.log(`Uploaded: ${file}`);
    }
  }
}

uploadLogs().catch(console.error);
```

**Schedule with cron** (run every hour at :05):

```bash
5 * * * * cd /path/to/app && bun run scripts/upload-logs.ts
```

## Docker Integration

### .dockerignore

```
logs/
*.log
*.log.gz
```

### Dockerfile

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Create logs directory
RUN mkdir -p /app/logs

EXPOSE 3000

CMD ["npm", "start"]
```

### Docker Compose with Volume

```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - '3000:3000'
    volumes:
      # Persist logs outside container
      - ./logs:/app/logs
    environment:
      NODE_ENV: production
      LOG_LEVEL: info
```

## NestJS Integration

```typescript
// src/shared/logger/logger.service.ts
import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import { LogService } from '@brmorillo/logger';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';

@Injectable()
export class LoggerService implements NestLoggerService {
  private logger: any;

  constructor(private configService: ConfigService) {
    const isProd = this.configService.get('NODE_ENV') === 'production';

    this.logger = LogService.getInstance({
      type: 'pino',
      level: this.configService.get('LOG_LEVEL', 'info'),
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
  }

  log(message: string, context?: string) {
    this.logger.info(message, { context });
  }

  error(message: string, trace?: string, context?: string) {
    this.logger.error(message, { trace, context });
  }

  warn(message: string, context?: string) {
    this.logger.warn(message, { context });
  }

  debug(message: string, context?: string) {
    this.logger.debug(message, { context });
  }
}
```

## Monitoring

Check log file status:

```bash
# List all log files
ls -lh logs/

# Check current log file size
ls -lh logs/app-$(date +%Y-%m-%d-%H).log

# Watch logs in real-time
tail -f logs/app-$(date +%Y-%m-%d-%H).log

# Check compressed logs
ls -lh logs/*.log.gz

# Disk usage
du -sh logs/
```

## Troubleshooting

### Permission Issues

```bash
# Ensure log directory is writable
chmod 755 logs/
```

### Disk Space

Monitor disk usage and adjust retention:

```typescript
fileTransport: {
  logDir: './logs',
  maxRetentionDays: 3, // Keep fewer days if disk space is limited
}
```

### High Log Volume

For very high traffic, consider:

1. Increase compression: Already enabled by default
2. Reduce retention: Lower `maxRetentionDays`
3. Upload to cloud more frequently: Run cron job every 30 minutes
4. Use log sampling: Only log a percentage of requests

## Performance

- **Overhead**: < 5% compared to console-only logging
- **Compression**: Reduces disk usage by ~85%
- **Rotation**: Happens in background, no blocking
- **Cleanup**: Runs during rotation checks, minimal impact

## Best Practices

1. **Always use file persistence in production**
2. **Set appropriate retention** based on compliance requirements
3. **Upload to cloud storage** for long-term archival
4. **Monitor disk usage** in production environments
5. **Use hourly rotation** for high-traffic apps
6. **Use daily rotation** for low-traffic apps
7. **Keep logs outside containers** using volumes
8. **Never commit logs** to version control

## Security

- **Sensitive Data**: Never log passwords, tokens, or PII
- **File Permissions**: Ensure logs are readable only by app user
- **Encryption**: Use encrypted storage for uploaded logs
- **Compliance**: Configure retention to meet GDPR, HIPAA, etc.

---

**Need help?** Open an issue on [GitHub](https://github.com/brmorillo/js-logger/issues)
