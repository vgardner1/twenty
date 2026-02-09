import { existsSync } from 'fs';
import * as fs from 'fs-extra';
import { join, resolve } from 'path';
import { inspect } from 'util';
import { OUTPUT_DIR } from 'twenty-shared/application';
import { runCliCommand } from '@/cli/__tests__/integration/utils/run-cli-command.util';
import { afterAll } from 'vitest';

inspect.defaultOptions.depth = 10;

describe('App function commands (E2E)', () => {
  const appPath = resolve(__dirname, '../');
  const generatedDir = join(appPath, 'generated');

  beforeAll(async () => {
    await runCliCommand({
      command: 'app:dev',
      args: [appPath],
      waitForOutput: '✓ Synced',
    });

    expect(existsSync(join(appPath, OUTPUT_DIR, 'manifest.json'))).toBe(true);
  });

  afterAll(async () => {
    await runCliCommand({
      command: 'app:uninstall',
      args: [appPath, '-y'],
      waitForOutput: 'Application uninstalled successfully',
    });

    // Clean up generated client files
    if (existsSync(generatedDir)) {
      await fs.remove(generatedDir);
    }
  });

  describe('function:execute', () => {
    it('should error when no function identifier is provided', async () => {
      const result = await runCliCommand({
        command: 'function:execute',
        args: [appPath],
        timeout: 10_000,
      });

      expect(result.success).toBe(false);
      expect(result.output).toContain(
        'Either --functionName (-n) or --functionUniversalIdentifier (-u) is required',
      );
    });

    it('should error with invalid JSON payload', async () => {
      const result = await runCliCommand({
        command: 'function:execute',
        args: [appPath, '-n', 'root-function', '-p', 'not-json'],
        timeout: 10_000,
      });

      expect(result.success).toBe(false);
      expect(result.output).toContain('Invalid JSON payload');
    });

    it('should error when function name is not found', async () => {
      const result = await runCliCommand({
        command: 'function:execute',
        args: [appPath, '-n', 'nonexistent-function'],
        timeout: 15_000,
      });

      expect(result.success).toBe(false);
      expect(result.output).toContain('not found in application');
    });
  });

  describe('function:logs', () => {
    it('should start watching all function logs', async () => {
      const result = await runCliCommand({
        command: 'function:logs',
        args: [appPath],
        waitForOutput: 'Watching',
        timeout: 15_000,
      });

      expect(result.success).toBe(true);
      expect(result.output).toContain('Rich App');
      expect(result.output).toContain('functions');
    });

    it('should start watching logs for a specific function by name', async () => {
      const result = await runCliCommand({
        command: 'function:logs',
        args: [appPath, '-n', 'greeting-function'],
        waitForOutput: 'Watching',
        timeout: 15_000,
      });

      expect(result.success).toBe(true);
      expect(result.output).toContain('greeting-function');
    });
  });
});
