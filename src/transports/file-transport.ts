import { createWriteStream, WriteStream } from 'fs';
import { mkdir, readdir, stat, unlink } from 'fs/promises';
import { join } from 'path';
import type { FileTransportConfig } from '../interfaces/logger.interface';

/**
 * File transport for Pino with automatic rotation and compression
 */
export class FileTransport {
  private currentStream: WriteStream | null = null;
  private currentFileName: string = '';
  private config: Required<FileTransportConfig>;
  private rotationCheckInterval: NodeJS.Timeout | null = null;

  constructor(config: FileTransportConfig) {
    this.config = {
      logDir: config.logDir,
      rotationInterval: config.rotationInterval || 'hourly',
      maxRetentionDays: config.maxRetentionDays ?? 7,
      compress: config.compress ?? true,
      fileNamePattern: config.fileNamePattern || 'app',
    };

    this.initialize().catch(console.error);
  }

  /**
   * Initialize the file transport
   */
  private async initialize(): Promise<void> {
    // Ensure log directory exists
    await mkdir(this.config.logDir, { recursive: true });

    // Create initial stream
    this.rotateStream();

    // Check for rotation every minute
    this.rotationCheckInterval = setInterval(() => {
      this.checkAndRotate();
    }, 60_000);
  }

  /**
   * Generate log file name based on current timestamp
   */
  private getLogFileName(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');

    const timestamp =
      this.config.rotationInterval === 'hourly'
        ? `${year}-${month}-${day}-${hour}` // 2025-12-21-14
        : `${year}-${month}-${day}`; // 2025-12-21

    return join(this.config.logDir, `${this.config.fileNamePattern}-${timestamp}.log`);
  }

  /**
   * Check if rotation is needed and perform it
   */
  private checkAndRotate(): void {
    const newFileName = this.getLogFileName();

    if (newFileName !== this.currentFileName) {
      this.rotateStream();

      // Compress old logs
      if (this.config.compress) {
        this.compressOldLogs().catch((error) => {
          console.error('[FileTransport] Failed to compress logs:', error);
        });
      }

      // Cleanup old logs
      this.cleanupOldLogs().catch((error) => {
        console.error('[FileTransport] Failed to cleanup logs:', error);
      });
    }
  }

  /**
   * Rotate the log stream
   */
  private rotateStream(): void {
    // Close current stream
    if (this.currentStream) {
      this.currentStream.end();
    }

    // Create new stream
    this.currentFileName = this.getLogFileName();
    this.currentStream = createWriteStream(this.currentFileName, { flags: 'a' });

    console.log(`[FileTransport] Rotated to: ${this.currentFileName}`);
  }

  /**
   * Get the current write stream
   */
  public getStream(): WriteStream | null {
    return this.currentStream;
  }

  /**
   * Compress old log files (not the current one)
   */
  private async compressOldLogs(): Promise<void> {
    try {
      const { createGzip } = await import('zlib');
      const { pipeline } = await import('stream/promises');
      const { createReadStream } = await import('fs');

      const files = await readdir(this.config.logDir);
      const currentBaseName = this.currentFileName.split('/').pop();

      for (const file of files) {
        // Only compress .log files (not .log.gz) and skip current file
        if (file.endsWith('.log') && file !== currentBaseName) {
          const sourcePath = join(this.config.logDir, file);
          const destPath = join(this.config.logDir, `${file}.gz`);

          try {
            await pipeline(
              createReadStream(sourcePath),
              createGzip(),
              createWriteStream(destPath)
            );

            // Remove original file after compression
            await unlink(sourcePath);
            console.log(`[FileTransport] Compressed: ${file} → ${file}.gz`);
          } catch (error) {
            console.error(`[FileTransport] Failed to compress ${file}:`, error);
          }
        }
      }
    } catch (error) {
      console.error('[FileTransport] Failed to compress logs:', error);
    }
  }

  /**
   * Remove logs older than maxRetentionDays
   */
  private async cleanupOldLogs(): Promise<void> {
    try {
      const files = await readdir(this.config.logDir);
      const now = Date.now();
      const maxAge = this.config.maxRetentionDays * 24 * 60 * 60 * 1000;

      for (const file of files) {
        if (
          file.startsWith(this.config.fileNamePattern) &&
          (file.endsWith('.log') || file.endsWith('.log.gz'))
        ) {
          const filePath = join(this.config.logDir, file);
          const fileStats = await stat(filePath);
          const fileAge = now - fileStats.mtimeMs;

          if (fileAge > maxAge) {
            await unlink(filePath);
            console.log(`[FileTransport] Deleted old log: ${file}`);
          }
        }
      }
    } catch (error) {
      console.error('[FileTransport] Failed to cleanup logs:', error);
    }
  }

  /**
   * Close the transport and clean up resources
   */
  public close(): void {
    if (this.rotationCheckInterval) {
      clearInterval(this.rotationCheckInterval);
      this.rotationCheckInterval = null;
    }

    if (this.currentStream) {
      this.currentStream.end();
      this.currentStream = null;
    }
  }
}
