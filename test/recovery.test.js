import assert from 'node:assert/strict';
import { test } from 'node:test';

import { listTasksWithRecovery } from '../examples/task-manager/recovery.js';
import { createTaskSurface } from '../examples/task-manager/surface.js';

test('the task client rediscovers the contract and repairs the stale read once', async () => {
  const surface = createTaskSurface();
  const caller = { role: 'editor' };
  await surface.execute({ command: 'create_task', context: { title: 'Example' } }, caller);

  const requests = [];
  const reply = await listTasksWithRecovery(async envelope => {
    requests.push(envelope);
    return surface.execute(envelope, caller);
  });

  assert.deepEqual(requests, [
    { command: 'list_tasks', context: { includeCompleted: true } },
    { command: 'describe_commands' },
    { command: 'list_tasks', context: {} }
  ]);
  assert.deepEqual(reply, {
    ok: true, result: [{ id: 1, title: 'Example', completed: false }]
  });
});

test('the task client stops on every discovery result that cannot justify a retry', async t => {
  const stale = { ok: false, error: { code: 'UNKNOWN_COMMAND' } };
  for (const [reason, discovery] of [
    ['discovery failure', { ok: false, error: { code: 'UNKNOWN_COMMAND' } }],
    ['command absent', { ok: true, result: { commands: [] } }],
    ['write effect', { ok: true, result: { commands: [{ name: 'list_tasks', effect: 'write' }] } }],
    ['unknown required input', {
      ok: true,
      result: {
        commands: [{
          name: 'list_tasks',
          effect: 'read',
          inputSchema: {
            type: 'object',
            properties: { scope: { type: 'string' } },
            required: ['scope']
          }
        }]
      }
    }]
  ]) {
    await t.test(reason, async () => {
      const calls = [];
      const reply = await listTasksWithRecovery(async ({ command }) => {
        calls.push(command);
        return command === 'describe_commands' ? discovery : stale;
      });
      assert.deepEqual(calls, ['list_tasks', 'describe_commands']);
      assert.equal(reply, stale);
    });
  }
});

test('the task client returns a second rejection and skips rediscovery on other errors', async () => {
  const surface = createTaskSurface();
  const caller = { role: 'reader' };
  const calls = [];
  const invalid = { ok: false, error: { code: 'INVALID_CONTEXT' } };
  const reply = await listTasksWithRecovery(async envelope => {
    calls.push(envelope.command);
    return envelope.command === 'describe_commands' ? surface.execute(envelope, caller) : invalid;
  });
  assert.deepEqual(calls, ['list_tasks', 'describe_commands', 'list_tasks']);
  assert.equal(reply, invalid);

  const error = { ok: false, error: { code: 'INTERNAL_ERROR' } };
  const otherCalls = [];
  assert.equal(await listTasksWithRecovery(async ({ command }) => {
    otherCalls.push(command);
    return error;
  }), error);
  assert.deepEqual(otherCalls, ['list_tasks']);
});
