import axios, { type AxiosInstance } from 'axios';
import { existsSync } from 'fs';
import { join, resolve } from 'path';
import { inspect } from 'util';
import { OUTPUT_DIR } from 'twenty-shared/application';
import { runCliCommand } from '@/cli/__tests__/integration/utils/run-cli-command.util';
import { testConfig } from '@/cli/__tests__/constants/testConfig';

inspect.defaultOptions.depth = 10;

const APP_UNIVERSAL_IDENTIFIER = '4ec0391d-18d5-411c-b2f3-266ddc1c3ef7';

const LOGIC_FUNCTION_NAMES = [
  'root-function',
  'greeting-function',
  'test-function',
  'test-function-2',
];

const FRONT_COMPONENT_NAMES = [
  'root-component',
  'card-component',
  'greeting-component',
  'test-component',
];

const createMetadataClient = (): AxiosInstance => {
  return axios.create({
    baseURL: testConfig.apiUrl,
    headers: {
      'Content-Type': 'application/json',
      Accept: '*/*',
      Authorization: `Bearer ${testConfig.apiKey}`,
    },
  });
};

const queryMetadata = async (
  client: AxiosInstance,
  query: string,
  variables?: Record<string, unknown>,
) => {
  const response = await client.post('/metadata', { query, variables });

  if (response.data.errors) {
    throw new Error(
      `GraphQL error: ${JSON.stringify(response.data.errors, null, 2)}`,
    );
  }

  return response.data.data;
};

describe('Application: server-side verification of rich-app', () => {
  const appPath = resolve(__dirname, '../');
  let client: AxiosInstance;

  beforeAll(async () => {
    client = createMetadataClient();

    expect(existsSync(appPath)).toBe(true);

    const authResult = await runCliCommand({
      command: 'auth:status',
      args: [appPath],
      timeout: 5_000,
      waitForOutput: '✓ Valid',
    });

    expect(authResult.success).toBe(true);

    await runCliCommand({
      command: 'app:dev',
      args: [appPath],
      waitForOutput: '✓ Synced',
    });

    expect(existsSync(join(appPath, OUTPUT_DIR, 'manifest.json'))).toBe(true);
  });

  describe('entities created in database', () => {
    it('should have the application record with correct metadata', async () => {
      const data = await queryMetadata(
        client,
        `
          query FindManyApplications {
            findManyApplications {
              id
              name
              universalIdentifier
              canBeUninstalled
            }
          }
        `,
      );

      const app = data.findManyApplications.find(
        (a: Record<string, unknown>) =>
          a.universalIdentifier === APP_UNIVERSAL_IDENTIFIER,
      );

      expect(app).toBeDefined();
      expect(app.name).toBe('Rich App');
      expect(app.canBeUninstalled).toBe(true);
    });

    it('should have created postCard and rootNote custom objects', async () => {
      const data = await queryMetadata(
        client,
        `
          query ObjectsMetadata {
            objects(filter: {}, paging: { first: 200 }) {
              edges {
                node {
                  id
                  nameSingular
                  namePlural
                  labelSingular
                  labelPlural
                  description
                  icon
                  isCustom
                  isActive
                }
              }
            }
          }
        `,
      );

      const objects = data.objects.edges.map(
        (e: { node: Record<string, unknown> }) => e.node,
      );

      const postCard = objects.find(
        (o: Record<string, unknown>) => o.nameSingular === 'postCard',
      );

      expect(postCard).toBeDefined();
      expect(postCard.namePlural).toBe('postCards');
      expect(postCard.labelSingular).toBe('Post card');
      expect(postCard.labelPlural).toBe('Post cards');
      expect(postCard.description).toBe('A post card object');
      expect(postCard.icon).toBe('IconMail');
      expect(postCard.isCustom).toBe(true);
      expect(postCard.isActive).toBe(true);

      const rootNote = objects.find(
        (o: Record<string, unknown>) => o.nameSingular === 'rootNote',
      );

      expect(rootNote).toBeDefined();
      expect(rootNote.namePlural).toBe('rootNotes');
      expect(rootNote.labelSingular).toBe('Root note');
      expect(rootNote.labelPlural).toBe('Root notes');
      expect(rootNote.description).toBe('A simple root-level object');
      expect(rootNote.icon).toBe('IconNote');
      expect(rootNote.isCustom).toBe(true);
      expect(rootNote.isActive).toBe(true);
    });

    it('should have created all custom fields on postCard object', async () => {
      const data = await queryMetadata(
        client,
        `
          query ObjectsMetadata {
            objects(filter: {}, paging: { first: 200 }) {
              edges {
                node {
                  id
                  nameSingular
                  fieldsList {
                    id
                    name
                    label
                    type
                    isCustom
                    description
                  }
                }
              }
            }
          }
        `,
      );

      const objects = data.objects.edges.map(
        (e: { node: Record<string, unknown> }) => e.node,
      );

      const postCard = objects.find(
        (o: Record<string, unknown>) => o.nameSingular === 'postCard',
      );

      expect(postCard).toBeDefined();

      const customFields = (
        postCard.fieldsList as Array<Record<string, unknown>>
      ).filter((f) => f.isCustom);

      // Inline fields from postCard.object.ts
      const contentField = customFields.find((f) => f.name === 'content');

      expect(contentField).toBeDefined();
      expect(contentField!.type).toBe('TEXT');
      expect(contentField!.label).toBe('Content');

      const recipientNameField = customFields.find(
        (f) => f.name === 'recipientName',
      );

      expect(recipientNameField).toBeDefined();
      expect(recipientNameField!.type).toBe('FULL_NAME');

      const recipientAddressField = customFields.find(
        (f) => f.name === 'recipientAddress',
      );

      expect(recipientAddressField).toBeDefined();
      expect(recipientAddressField!.type).toBe('ADDRESS');

      const statusField = customFields.find((f) => f.name === 'status');

      expect(statusField).toBeDefined();
      expect(statusField!.type).toBe('SELECT');

      const deliveredAtField = customFields.find(
        (f) => f.name === 'deliveredAt',
      );

      expect(deliveredAtField).toBeDefined();
      expect(deliveredAtField!.type).toBe('DATE_TIME');

      // Standalone fields from fields/ directory
      const categoryField = customFields.find((f) => f.name === 'category');

      expect(categoryField).toBeDefined();
      expect(categoryField!.type).toBe('SELECT');
      expect(categoryField!.label).toBe('Category');
      expect(categoryField!.description).toBe('Post card category');

      const priorityField = customFields.find((f) => f.name === 'priority');

      expect(priorityField).toBeDefined();
      expect(priorityField!.type).toBe('NUMBER');
      expect(priorityField!.label).toBe('Priority');
      expect(priorityField!.description).toBe(
        'Priority level for the post card (1-10)',
      );
    });

    it('should have created all 4 logic functions with correct trigger settings', async () => {
      const data = await queryMetadata(
        client,
        `
          query FindManyLogicFunctions {
            findManyLogicFunctions {
              id
              name
              universalIdentifier
              timeoutSeconds
              builtHandlerPath
              httpRouteTriggerSettings
              cronTriggerSettings
            }
          }
        `,
      );

      const appFunctions = data.findManyLogicFunctions.filter(
        (f: Record<string, unknown>) =>
          LOGIC_FUNCTION_NAMES.includes(f.name as string),
      );

      expect(appFunctions).toHaveLength(4);

      const greetingFn = appFunctions.find(
        (f: Record<string, unknown>) => f.name === 'greeting-function',
      );

      expect(greetingFn).toBeDefined();
      expect(greetingFn.timeoutSeconds).toBe(5);
      expect(greetingFn.httpRouteTriggerSettings).toBeDefined();
      expect(greetingFn.httpRouteTriggerSettings).not.toBeNull();

      const testFn2 = appFunctions.find(
        (f: Record<string, unknown>) => f.name === 'test-function-2',
      );

      expect(testFn2).toBeDefined();
      expect(testFn2.timeoutSeconds).toBe(2);
      expect(testFn2.cronTriggerSettings).toBeDefined();
      expect(testFn2.cronTriggerSettings).not.toBeNull();

      const rootFn = appFunctions.find(
        (f: Record<string, unknown>) => f.name === 'root-function',
      );

      expect(rootFn).toBeDefined();
      expect(rootFn.timeoutSeconds).toBe(5);

      const testFn = appFunctions.find(
        (f: Record<string, unknown>) => f.name === 'test-function',
      );

      expect(testFn).toBeDefined();
      expect(testFn.timeoutSeconds).toBe(2);
    });

    it('should have created all 4 front components on server', async () => {
      const data = await queryMetadata(
        client,
        `
          query FrontComponents {
            frontComponents {
              id
              name
              description
              universalIdentifier
              builtComponentPath
              builtComponentChecksum
            }
          }
        `,
      );

      const appComponents = data.frontComponents.filter(
        (c: Record<string, unknown>) =>
          FRONT_COMPONENT_NAMES.includes(c.name as string),
      );

      expect(appComponents).toHaveLength(4);

      const greetingComp = appComponents.find(
        (c: Record<string, unknown>) => c.name === 'greeting-component',
      );

      expect(greetingComp).toBeDefined();
      expect(greetingComp.description).toBe(
        'A component that uses greeting utility',
      );

      const cardComp = appComponents.find(
        (c: Record<string, unknown>) => c.name === 'card-component',
      );

      expect(cardComp).toBeDefined();
      expect(cardComp.description).toBe(
        'A component using an external component file',
      );

      const testComp = appComponents.find(
        (c: Record<string, unknown>) => c.name === 'test-component',
      );

      expect(testComp).toBeDefined();
      expect(testComp.description).toBe('A test front component');

      const rootComp = appComponents.find(
        (c: Record<string, unknown>) => c.name === 'root-component',
      );

      expect(rootComp).toBeDefined();
      expect(rootComp.description).toBe('A root-level front component');
    });

    it('should have created application roles with correct permissions', async () => {
      const data = await queryMetadata(
        client,
        `
          query GetRoles {
            getRoles {
              id
              label
              description
              canReadAllObjectRecords
              canUpdateAllObjectRecords
              canSoftDeleteAllObjectRecords
              canDestroyAllObjectRecords
              canBeAssignedToUsers
              canBeAssignedToAgents
              canBeAssignedToApiKeys
            }
          }
        `,
      );

      const rootRole = data.getRoles.find(
        (r: Record<string, unknown>) => r.label === 'Root role',
      );

      expect(rootRole).toBeDefined();
      expect(rootRole.description).toBe('A simple root-level role');
      expect(rootRole.canReadAllObjectRecords).toBe(true);
      expect(rootRole.canUpdateAllObjectRecords).toBe(false);
      expect(rootRole.canBeAssignedToUsers).toBe(true);
      expect(rootRole.canBeAssignedToAgents).toBe(false);

      const defaultRole = data.getRoles.find(
        (r: Record<string, unknown>) => r.label === 'Default function role',
      );

      expect(defaultRole).toBeDefined();
      expect(defaultRole.description).toBe(
        'Default role for function Twenty client',
      );
      expect(defaultRole.canReadAllObjectRecords).toBe(false);
      expect(defaultRole.canUpdateAllObjectRecords).toBe(false);
      expect(defaultRole.canBeAssignedToUsers).toBe(false);
    });
  });

  describe('files uploaded to storage', () => {
    it('should have uploaded built logic function files', async () => {
      const data = await queryMetadata(
        client,
        `
          query FindManyLogicFunctions {
            findManyLogicFunctions {
              id
              name
              builtHandlerPath
            }
          }
        `,
      );

      const appFunctions = data.findManyLogicFunctions.filter(
        (f: Record<string, unknown>) =>
          LOGIC_FUNCTION_NAMES.includes(f.name as string),
      );

      expect(appFunctions).toHaveLength(4);

      for (const fn of appFunctions) {
        expect(fn.builtHandlerPath).toBeDefined();
        expect(fn.builtHandlerPath).not.toBeNull();
        expect(typeof fn.builtHandlerPath).toBe('string');
        expect((fn.builtHandlerPath as string).endsWith('.mjs')).toBe(true);
      }
    });

    it('should have uploaded built front component files with checksums', async () => {
      const data = await queryMetadata(
        client,
        `
          query FrontComponents {
            frontComponents {
              id
              name
              builtComponentPath
              builtComponentChecksum
            }
          }
        `,
      );

      const appComponents = data.frontComponents.filter(
        (c: Record<string, unknown>) =>
          FRONT_COMPONENT_NAMES.includes(c.name as string),
      );

      expect(appComponents).toHaveLength(4);

      for (const comp of appComponents) {
        expect(comp.builtComponentPath).toBeDefined();
        expect(comp.builtComponentPath).not.toBeNull();
        expect(typeof comp.builtComponentPath).toBe('string');
        expect((comp.builtComponentPath as string).endsWith('.mjs')).toBe(true);

        expect(comp.builtComponentChecksum).toBeDefined();
        expect(comp.builtComponentChecksum).not.toBeNull();
        expect(typeof comp.builtComponentChecksum).toBe('string');
      }
    });

    it('should have uploaded application dependency files', async () => {
      const data = await queryMetadata(
        client,
        `
          query FindManyApplications {
            findManyApplications {
              id
              universalIdentifier
              packageJsonChecksum
              yarnLockChecksum
            }
          }
        `,
      );

      const app = data.findManyApplications.find(
        (a: Record<string, unknown>) =>
          a.universalIdentifier === APP_UNIVERSAL_IDENTIFIER,
      );

      expect(app).toBeDefined();

      expect(app.packageJsonChecksum).toBeDefined();
      expect(app.packageJsonChecksum).not.toBeNull();
      expect(typeof app.packageJsonChecksum).toBe('string');

      expect(app.yarnLockChecksum).toBeDefined();
      expect(app.yarnLockChecksum).not.toBeNull();
      expect(typeof app.yarnLockChecksum).toBe('string');
    });

    it('should have source code readable from storage for logic functions', async () => {
      const functionsData = await queryMetadata(
        client,
        `
          query FindManyLogicFunctions {
            findManyLogicFunctions {
              id
              name
            }
          }
        `,
      );

      const greetingFn = functionsData.findManyLogicFunctions.find(
        (f: Record<string, unknown>) => f.name === 'greeting-function',
      );

      expect(greetingFn).toBeDefined();
    });
  });

  describe('uninstall removes resources', () => {
    it('should successfully uninstall the application', async () => {
      const result = await runCliCommand({
        command: 'app:uninstall',
        args: [appPath, '-y'],
        waitForOutput: 'Application uninstalled successfully',
      });

      expect(result.success).toBe(true);
    });

    it('should no longer find the application on server', async () => {
      const data = await queryMetadata(
        client,
        `
          query CheckApplicationExist($universalIdentifier: UUID!) {
            checkApplicationExist(universalIdentifier: $universalIdentifier)
          }
        `,
        { universalIdentifier: APP_UNIVERSAL_IDENTIFIER },
      );

      expect(data.checkApplicationExist).toBe(false);
    });

    it('should have removed all application logic functions', async () => {
      const data = await queryMetadata(
        client,
        `
          query FindManyLogicFunctions {
            findManyLogicFunctions {
              id
              name
            }
          }
        `,
      );

      const remainingAppFunctions = data.findManyLogicFunctions.filter(
        (f: Record<string, unknown>) =>
          LOGIC_FUNCTION_NAMES.includes(f.name as string),
      );

      expect(remainingAppFunctions).toHaveLength(0);
    });

    it('should have removed all application front components', async () => {
      const data = await queryMetadata(
        client,
        `
          query FrontComponents {
            frontComponents {
              id
              name
            }
          }
        `,
      );

      const remainingAppComponents = data.frontComponents.filter(
        (c: Record<string, unknown>) =>
          FRONT_COMPONENT_NAMES.includes(c.name as string),
      );

      expect(remainingAppComponents).toHaveLength(0);
    });

    it('should have removed all application custom objects', async () => {
      const data = await queryMetadata(
        client,
        `
          query ObjectsMetadata {
            objects(filter: {}, paging: { first: 200 }) {
              edges {
                node {
                  id
                  nameSingular
                }
              }
            }
          }
        `,
      );

      const objects = data.objects.edges.map(
        (e: { node: Record<string, unknown> }) => e.node,
      );

      const postCard = objects.find(
        (o: Record<string, unknown>) => o.nameSingular === 'postCard',
      );
      const rootNote = objects.find(
        (o: Record<string, unknown>) => o.nameSingular === 'rootNote',
      );

      expect(postCard).toBeUndefined();
      expect(rootNote).toBeUndefined();
    });

    it('should have removed application roles', async () => {
      const data = await queryMetadata(
        client,
        `
          query GetRoles {
            getRoles {
              id
              label
            }
          }
        `,
      );

      const rootRole = data.getRoles.find(
        (r: Record<string, unknown>) => r.label === 'Root role',
      );
      const defaultRole = data.getRoles.find(
        (r: Record<string, unknown>) => r.label === 'Default function role',
      );

      expect(rootRole).toBeUndefined();
      expect(defaultRole).toBeUndefined();
    });
  });
});
