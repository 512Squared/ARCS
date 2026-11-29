import Ajv2020 from 'ajv/dist/2020.js';

const ajv = new Ajv2020({ ownProperties: true });
const listCommand = 'list_tasks';

export async function listTasksWithRecovery(send) {
  // Simulate an old client that explicitly requested completed tasks too.
  const firstReply = await send({ command: listCommand, context: { includeCompleted: true } });
  if (firstReply.ok || !['UNKNOWN_COMMAND', 'INVALID_CONTEXT'].includes(firstReply.error.code)) {
    return firstReply;
  }

  const discovery = await send({ command: 'describe_commands' });
  if (!discovery.ok) return firstReply;

  const contract = discovery.result.commands.find(candidate => candidate.name === listCommand);
  if (contract?.effect !== 'read') return firstReply;

  // This client knows how to express "list all tasks" with the current contract.
  const context = {};
  if (!ajv.validate(contract.inputSchema, context)) return firstReply;
  return send({ command: listCommand, context });
}
