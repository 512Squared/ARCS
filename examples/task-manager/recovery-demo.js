import { listTasksWithRecovery } from './recovery.js';

const endpoint = 'http://127.0.0.1:3000/command';

const result = await listTasksWithRecovery(async envelope => {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(envelope),
    signal: AbortSignal.timeout(5000)
  });
  const reply = await response.json();
  console.log(`${envelope.command} ${JSON.stringify(envelope.context ?? {})} → ${reply.ok ? 'OK' : reply.error.code}`);
  return reply;
});

if (result.ok) {
  console.log(JSON.stringify(result.result, null, 2));
} else {
  console.error(result.error.message);
  process.exitCode = 1;
}
