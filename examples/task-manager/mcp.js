import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createMcpServer } from '../../src/adapters/mcp.js';
import { createTaskSurface } from './surface.js';

const server = createMcpServer(createTaskSurface(), {
  caller: { role: 'editor' },
  name: 'arcs-task-manager',
  version: '0.1.0'
});
await server.connect(new StdioServerTransport());
