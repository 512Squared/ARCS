import { compileRegistry, discoveryCommand } from './registry.js';

export { auditCommands } from './registry.js';

const emptyInput = { type: 'object', additionalProperties: false };
const discoveryContract = {
  name: discoveryCommand,
  summary: 'List the commands and input contracts available to this caller.',
  status: 'active',
  effect: 'read',
  inputSchema: emptyInput
};

const isObject = value => value !== null && typeof value === 'object'
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));

const failure = (code, message, issues) => ({
  ok: false,
  error: issues ? { code, message, issues } : { code, message }
});

function describe(name, contract) {
  const { summary, status, effect, inputSchema } = contract;
  return { name, summary, status, effect, inputSchema };
}

export function createCommandSurface({ contracts, handlers, authorize }) {
  if (typeof authorize !== 'function') throw new TypeError('authorize is required');

  const { registry, errors } = compileRegistry(contracts, handlers);
  if (errors.length) throw new Error(`Command audit failed:\n${errors.join('\n')}`);

  async function allows(metadata, caller) {
    return (await authorize(structuredClone(metadata), caller)) === true;
  }

  async function discover(caller, { modelOnly = false } = {}) {
    const commands = [];
    if (!modelOnly && await allows(discoveryContract, caller)) commands.push(discoveryContract);

    for (const [name, { contract }] of registry) {
      if (modelOnly && !contract.modelFacing) continue;
      const metadata = describe(name, contract);
      if (await allows(metadata, caller)) commands.push(metadata);
    }

    return structuredClone(commands);
  }

  async function execute(envelope, caller, { modelOnly = false } = {}) {
    if (!isObject(envelope) || !Object.hasOwn(envelope, 'command')
      || typeof envelope.command !== 'string' || !envelope.command
      || Object.keys(envelope).some(key => !['command', 'context', 'options'].includes(key))) {
      return failure('INVALID_ENVELOPE', 'Expected a command and optional context and options objects.');
    }

    const { command, context = {}, options = {} } = envelope;
    if (!isObject(context) || !isObject(options)) {
      return failure('INVALID_ENVELOPE', 'Context and options must be objects.');
    }

    try {
      if (command === discoveryCommand && !modelOnly) {
        if (!await allows(discoveryContract, caller)) {
          return failure('UNKNOWN_COMMAND', 'Command unavailable.');
        }
        if (Object.keys(context).length) {
          return failure('INVALID_CONTEXT', 'Discovery takes an empty context.');
        }
        return { ok: true, result: { commands: await discover(caller) } };
      }

      const entry = registry.get(command);
      if (!entry || (modelOnly && !entry.contract.modelFacing)
        || !await allows(describe(command, entry.contract), caller)) {
        return failure('UNKNOWN_COMMAND', 'Command unavailable.');
      }

      if (!entry.validate(context)) {
        const issues = entry.validate.errors.map(({ instancePath, keyword, message }) => ({
          path: instancePath, keyword, message
        }));
        return failure('INVALID_CONTEXT', 'Context does not satisfy the command contract.', issues);
      }

      const result = await entry.handler({ context, options, caller });
      return { ok: true, result: result ?? null };
    } catch {
      return failure('INTERNAL_ERROR', 'Command execution failed.');
    }
  }

  return Object.freeze({ discover, execute });
}
