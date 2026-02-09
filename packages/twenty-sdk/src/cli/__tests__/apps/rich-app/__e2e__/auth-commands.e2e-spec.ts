import { inspect } from 'util';
import { runCliCommand } from '@/cli/__tests__/integration/utils/run-cli-command.util';
import { testConfig } from '@/cli/__tests__/constants/testConfig';

inspect.defaultOptions.depth = 10;

describe('Auth commands (E2E)', () => {
  it('auth:status should show valid authentication', async () => {
    const result = await runCliCommand({
      command: 'auth:status',
      waitForOutput: '✓ Valid',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
    expect(result.output).toContain('Authentication Status');
    expect(result.output).toContain('API URL');
    expect(result.output).toContain('API Key');
  });

  it('auth:list should show available workspaces', async () => {
    const result = await runCliCommand({
      command: 'auth:list',
      waitForOutput: 'Available workspaces',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
    expect(result.output).toContain('authenticated');
  });

  it('auth:logout should successfully log out', async () => {
    const result = await runCliCommand({
      command: 'auth:logout',
      waitForOutput: 'Successfully logged out',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
  });

  it('auth:status should show not authenticated after logout', async () => {
    const result = await runCliCommand({
      command: 'auth:status',
      timeout: 3_000,
    });

    // auth:status exits 0 even when not authenticated, but output differs
    expect(result.output).toMatch(/Not authenticated|Not set|Invalid/);
  });

  it('auth:login should re-authenticate with CLI flags', async () => {
    const result = await runCliCommand({
      command: 'auth:login',
      args: ['--api-key', testConfig.apiKey!, '--api-url', testConfig.apiUrl],
      waitForOutput: 'Successfully authenticated',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
  });

  it('auth:status should show valid after re-login', async () => {
    const result = await runCliCommand({
      command: 'auth:status',
      waitForOutput: '✓ Valid',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
  });

  it('auth:login should re-authenticate with specific workspace', async () => {
    const result = await runCliCommand({
      command: 'auth:login',
      args: [
        '--api-key',
        testConfig.apiKey!,
        '--api-url',
        testConfig.apiUrl,
        '--workspace',
        'test-workspace',
      ],
      waitForOutput: 'Successfully authenticated',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
  });

  it('auth:status should show valid after login with test-workspace', async () => {
    const result = await runCliCommand({
      command: 'auth:status',
      args: ['--workspace', 'test-workspace'],
      waitForOutput: '✓ Valid',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
  });

  it('auth:status should show not authenticated for not existing workspace', async () => {
    const result = await runCliCommand({
      command: 'auth:status',
      args: ['--workspace', 'nonexistent-workspace'],
      timeout: 3_000,
    });

    // auth:status exits 0 even when not authenticated, but output differs
    expect(result.output).toMatch(/Not authenticated|Not set|Invalid/);
  });

  it('auth:switch should report already default workspace', async () => {
    const result = await runCliCommand({
      command: 'auth:switch',
      args: ['default'],
      waitForOutput: 'is already the default workspace',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
  });

  it('auth:switch should switch to default test-workspace workspace', async () => {
    const result = await runCliCommand({
      command: 'auth:switch',
      args: ['default', '--workspace', 'test-workspace'],
      waitForOutput: 'Switched default workspace to "test-workspace"',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
  });

  it('auth:switch should switch back to default', async () => {
    const result = await runCliCommand({
      command: 'auth:switch',
      args: ['default', '--workspace', 'default'],
      waitForOutput: 'Switched default workspace to "default"',
      timeout: 3_000,
    });

    expect(result.success).toBe(true);
  });
});
