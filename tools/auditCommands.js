import { auditCommands } from '../src/index.js';
import { contracts, makeHandlers } from '../examples/task-manager/surface.js';

const errors = auditCommands(contracts, makeHandlers());
if (errors.length) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else {
  console.log(`Command audit passed for ${Object.keys(contracts).length} task-manager contracts.`);
}
