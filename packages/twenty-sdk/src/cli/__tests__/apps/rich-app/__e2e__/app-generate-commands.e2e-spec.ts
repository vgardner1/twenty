import { existsSync } from 'fs';
import { join, resolve } from 'path';
import { inspect } from 'util';
import { runCliCommand } from '@/cli/__tests__/integration/utils/run-cli-command.util';

inspect.defaultOptions.depth = 10;

describe('App generate (E2E)', () => {
  const appPath = resolve(__dirname, '../');
  const generatedDir = join(appPath, 'generated');

  it('should generate Twenty client from GraphQL schema', async () => {
    const result = await runCliCommand({
      command: 'app:generate',
      args: [appPath],
      waitForOutput: 'Client generated successfully',
      timeout: 30_000,
    });

    expect(result.success).toBe(true);
    expect(existsSync(generatedDir)).toBe(true);
  });
});
