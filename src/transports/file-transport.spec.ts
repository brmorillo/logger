import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { FileTransport } from './file-transport';
import { existsSync, mkdirSync, rmSync, readdirSync } from 'fs';
import { join } from 'path';

describe('FileTransport', () => {
  const testLogDir = join(process.cwd(), 'test-logs');

  beforeEach(() => {
    // Clean up test directory before each test
    if (existsSync(testLogDir)) {
      rmSync(testLogDir, { recursive: true, force: true });
    }
    mkdirSync(testLogDir, { recursive: true });
  });

  afterEach(() => {
    // Clean up test directory after each test
    if (existsSync(testLogDir)) {
      rmSync(testLogDir, { recursive: true, force: true });
    }
  });

  it('should create log directory if it does not exist', async () => {
    const transport = new FileTransport({
      logDir: testLogDir,
      rotationInterval: 'hourly',
      maxRetentionDays: 1,
      compress: false,
    });

    // Wait for initialization
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(existsSync(testLogDir)).toBe(true);
    transport.close();
  });

  it('should create log file with correct naming pattern', async () => {
    const transport = new FileTransport({
      logDir: testLogDir,
      rotationInterval: 'hourly',
      maxRetentionDays: 1,
      compress: false,
      fileNamePattern: 'test-app',
    });

    // Wait for initialization
    await new Promise((resolve) => setTimeout(resolve, 100));

    const files = readdirSync(testLogDir);
    const logFiles = files.filter((file) => file.startsWith('test-app'));

    expect(logFiles.length).toBeGreaterThan(0);
    expect(logFiles[0]).toMatch(/test-app-\d{4}-\d{2}-\d{2}-\d{2}\.log/);

    transport.close();
  });

  it('should create stream that is writable', async () => {
    const transport = new FileTransport({
      logDir: testLogDir,
      rotationInterval: 'hourly',
      maxRetentionDays: 1,
      compress: false,
    });

    // Wait for initialization
    await new Promise((resolve) => setTimeout(resolve, 100));

    const stream = transport.getStream();
    expect(stream).not.toBeNull();
    expect(stream?.writable).toBe(true);

    transport.close();
  });

  it('should use daily rotation when configured', async () => {
    const transport = new FileTransport({
      logDir: testLogDir,
      rotationInterval: 'daily',
      maxRetentionDays: 1,
      compress: false,
      fileNamePattern: 'daily-app',
    });

    // Wait for initialization
    await new Promise((resolve) => setTimeout(resolve, 100));

    const files = readdirSync(testLogDir);
    const logFiles = files.filter((file) => file.startsWith('daily-app'));

    expect(logFiles.length).toBeGreaterThan(0);
    // Daily format: daily-app-2025-12-21.log (no hour)
    expect(logFiles[0]).toMatch(/daily-app-\d{4}-\d{2}-\d{2}\.log/);
    expect(logFiles[0]).not.toMatch(/\d{4}-\d{2}-\d{2}-\d{2}/);

    transport.close();
  });

  it('should close stream when close() is called', async () => {
    const transport = new FileTransport({
      logDir: testLogDir,
      rotationInterval: 'hourly',
      maxRetentionDays: 1,
      compress: false,
    });

    // Wait for initialization
    await new Promise((resolve) => setTimeout(resolve, 100));

    const stream = transport.getStream();
    expect(stream?.writable).toBe(true);

    transport.close();

    // Wait for stream to close
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(stream?.writableEnded).toBe(true);
  });

  it('should apply default configuration values', async () => {
    const transport = new FileTransport({
      logDir: testLogDir,
    });

    // Wait for initialization
    await new Promise((resolve) => setTimeout(resolve, 100));

    const files = readdirSync(testLogDir);
    const logFiles = files.filter((file) => file.startsWith('app-'));

    // Should use default fileNamePattern: 'app'
    expect(logFiles.length).toBeGreaterThan(0);
    expect(logFiles[0]).toMatch(/app-\d{4}-\d{2}-\d{2}-\d{2}\.log/);

    transport.close();
  });
});
