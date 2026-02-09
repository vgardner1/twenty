import { OUTPUT_DIR } from 'twenty-shared/application';
import { existsSync } from 'fs';
import { join, resolve } from 'path';
import { inspect } from 'util';
import { runCliCommand } from '@/cli/__tests__/integration/utils/run-cli-command.util';
import { afterAll } from 'vitest';

inspect.defaultOptions.depth = 10;

describe('Application: install delete and reinstall rich-app', () => {
  const applicationName = 'rich-app';
  const appPath = resolve(__dirname, '../');

  afterAll(async () => {
    await runCliCommand({
      command: 'app:uninstall',
      args: [appPath, '-y'],
      waitForOutput: 'Application uninstalled successfully',
    });
  });

  it(`should successfully install ${applicationName} application`, async () => {
    await runCliCommand({
      command: 'app:dev',
      args: [appPath],
      waitForOutput: '✓ Synced',
    });

    expect(existsSync(join(appPath, OUTPUT_DIR, 'manifest.json'))).toBe(true);
  });

  it(`should successfully delete ${applicationName} application`, async () => {
    await runCliCommand({
      command: 'app:uninstall',
      args: [appPath, '-y'],
      waitForOutput: 'Application uninstalled successfully',
    });
  });

  it(`should successfully re-install ${applicationName} application`, async () => {
    await runCliCommand({
      command: 'app:dev',
      args: [appPath],
      waitForOutput: '✓ Synced',
    });

    expect(existsSync(join(appPath, OUTPUT_DIR, 'manifest.json'))).toBe(true);
  });
});
