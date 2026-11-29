import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { auditCommands, createCommandSurface } from '../src/index.js';
import { createHttpHandler } from '../src/adapters/http.js';
import { contracts, createTaskSurface, makeHandlers } from '../examples/task-manager/surface.js';

const editor = { role: 'editor' };
const reader = { role: 'reader' };

test('registry audit catches missing contracts, missing handlers, and invalid schemas', () => {
  const altered = structuredClone(contracts);
  delete altered.list_tasks;
  altered.complete_task.inputSchema.properties.id.type = 'nonsense';
  const handlers = makeHandlers();
  delete handlers.create_task;

  const errors = auditCommands(altered, handlers);
  assert.ok(errors.includes('list_tasks: missing contract'));
  assert.ok(errors.includes('create_task: missing handler'));
  assert.ok(errors.some(message => message.startsWith('complete_task:')));
  assert.throws(() => createCommandSurface({
    contracts: altered, handlers, authorize: () => true
  }), /Command audit failed/);
});

test('discovery and execution respect caller permissions and model exposure', async () => {
  const surface = createTaskSurface();
  const discovery = await surface.execute({ command: 'describe_commands' }, reader);
  assert.deepEqual(discovery.result.commands.map(contract => contract.name), [
    'describe_commands', 'list_tasks', 'count_tasks'
  ]);

  const denied = await surface.execute({ command: 'create_task', context: { title: 'Test' } }, reader);
  const absent = await surface.execute({ command: 'nonexistent' }, reader);
  assert.deepEqual(denied, absent);
  assert.equal((await surface.execute({ command: 'count_tasks' }, editor, {
    modelOnly: true
  })).error.code, 'UNKNOWN_COMMAND');

  const modelCommands = await surface.discover(editor, { modelOnly: true });
  assert.deepEqual(modelCommands.map(contract => contract.name), [
    'create_task', 'list_tasks', 'complete_task'
  ]);
});

test('discovery returns detached contracts and execution rejects invalid input', async () => {
  const surface = createTaskSurface();
  const [create] = await surface.discover(editor, { modelOnly: true });
  create.inputSchema.required.length = 0;

  const invalid = await surface.execute({ command: 'create_task', context: {} }, editor);
  assert.equal(invalid.error.code, 'INVALID_CONTEXT');
  assert.equal(invalid.error.issues[0].keyword, 'required');
  assert.equal((await surface.execute({ command: 'create_task', context: [] }, editor))
    .error.code, 'INVALID_ENVELOPE');
  assert.deepEqual(await surface.execute({ command: 'list_tasks' }, editor), { ok: true, result: [] });
});

test('unexpected handler errors are returned without internal details', async () => {
  const handlers = makeHandlers();
  handlers.list_tasks = () => { throw new Error('Storage backend detail'); };
  const surface = createCommandSurface({ contracts, handlers, authorize: () => true });
  assert.deepEqual(await surface.execute({ command: 'list_tasks' }, editor), {
    ok: false, error: { code: 'INTERNAL_ERROR', message: 'Command execution failed.' }
  });
});

test('HTTP adapter handles discovery, valid writes, and boundary failures', async t => {
  const server = createServer(createHttpHandler(createTaskSurface(), {
    resolveCaller: request => request.headers['x-example-caller'] === 'editor' ? editor : null,
    maxBodyBytes: 160
  }));
  t.after(() => new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve())));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  const url = `http://127.0.0.1:${server.address().port}/command`;
  const post = (body, caller = 'editor') => fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-example-caller': caller },
    body
  });

  assert.equal((await fetch(url)).status, 405);
  const unauthenticated = await post('{}', 'unknown');
  assert.equal(unauthenticated.status, 401);
  assert.equal((await unauthenticated.json()).error.code, 'UNAUTHENTICATED');
  assert.equal((await (await post('{')).json()).error.code, 'INVALID_JSON');
  const oversized = await post(' '.repeat(161));
  assert.equal(oversized.status, 413);
  assert.equal((await oversized.json()).error.code, 'PAYLOAD_TOO_LARGE');

  const discovery = await (await post(JSON.stringify({ command: 'describe_commands' }))).json();
  assert.ok(discovery.result.commands.some(command => command.name === 'count_tasks'));

  const created = await post(JSON.stringify({ command: 'create_task', context: { title: 'Example' } }));
  assert.equal(created.status, 200);
  assert.deepEqual((await created.json()).result, { id: 1, title: 'Example', completed: false });
});

test('MCP stdio lists and invokes the registered model tools', async t => {
  const entry = fileURLToPath(new URL('../examples/task-manager/mcp.js', import.meta.url));
  const client = new Client({ name: 'arcs-test', version: '1.0.0' });
  t.after(() => client.close());
  const transport = new StdioClientTransport({ command: process.execPath, args: [entry] });
  await client.connect(transport);

  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name), ['create_task', 'list_tasks', 'complete_task']);
  assert.deepEqual(tools[0].inputSchema, contracts.create_task.inputSchema);

  const invalid = await client.callTool({ name: 'create_task', arguments: {} });
  assert.equal(invalid.isError, true);
  assert.equal(JSON.parse(invalid.content[0].text).error.code, 'INVALID_CONTEXT');

  const created = await client.callTool({ name: 'create_task', arguments: { title: 'MCP task' } });
  assert.equal(JSON.parse(created.content[0].text).result.title, 'MCP task');

  const excluded = await client.callTool({ name: 'count_tasks', arguments: {} });
  assert.equal(excluded.isError, true);
  assert.equal(JSON.parse(excluded.content[0].text).error.code, 'UNKNOWN_COMMAND');
});
