import Ajv2020 from 'ajv/dist/2020.js';

export const discoveryCommand = 'describe_commands';

export function compileRegistry(contracts, handlers) {
  const ajv = new Ajv2020({ ownProperties: true });
  const errors = [];
  const registry = new Map();

  for (const [name, definition] of Object.entries(contracts)) {
    const startingErrorCount = errors.length;
    const handler = Object.hasOwn(handlers, name) ? handlers[name] : undefined;

    if (name === discoveryCommand || !/^[a-z][a-z0-9_]{0,127}$/.test(name)) {
      errors.push(`${name}: reserved or invalid command name`);
    }
    if (typeof handler !== 'function') errors.push(`${name}: missing handler`);

    try {
      const contract = structuredClone(definition);
      if (typeof contract.summary !== 'string' || !contract.summary.trim()) {
        throw new Error('summary must be a nonempty string');
      }
      if (!['read', 'write'].includes(contract.effect)) {
        throw new Error('effect must be read or write');
      }
      if (!['active', 'deprecated'].includes(contract.status)) {
        throw new Error('status must be active or deprecated');
      }
      if (typeof contract.modelFacing !== 'boolean') {
        throw new Error('modelFacing must explicitly opt in or out');
      }
      if (contract.inputSchema?.type !== 'object') {
        throw new Error('inputSchema must declare an object at the root');
      }

      const validate = ajv.compile(contract.inputSchema);
      if (errors.length === startingErrorCount) {
        registry.set(name, { contract, handler, validate });
      }
    } catch (error) {
      errors.push(`${name}: ${error.message}`);
    }
  }

  for (const name of Object.keys(handlers)) {
    if (!Object.hasOwn(contracts, name)) errors.push(`${name}: missing contract`);
  }

  return { registry, errors };
}

export function auditCommands(contracts, handlers) {
  const { errors } = compileRegistry(contracts, handlers);
  return errors;
}
