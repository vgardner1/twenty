import { existsSync } from 'fs';
import { resolve } from 'path';
import { inspect } from 'util';
import { runCliCommand } from '@/cli/__tests__/integration/utils/run-cli-command.util';

inspect.defaultOptions.depth = 10;

describe('Application auth:status', () => {
  const appPath = resolve(__dirname, '../');

  it(`should be valid`, async () => {
    expect(existsSync(appPath)).toBe(true);

    const result = await runCliCommand({
      command: 'auth:status',
      args: [appPath],
      timeout: 5_000,
      waitForOutput: '✓ Valid',
    });

    expect(result.success).toBe(true);
  });
});
