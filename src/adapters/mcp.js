import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

export function createMcpServer(surface, { caller, name, version }) {
  const server = new Server({ name, version }, { capabilities: { tools: {} } });
  const modelView = { modelOnly: true };

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: (await surface.discover(caller, modelView)).map(({ name, summary, inputSchema }) => ({
      name,
      description: summary,
      inputSchema
    }))
  }));

  server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const result = await surface.execute({
      command: params.name,
      context: params.arguments ?? {}
    }, caller, modelView);

    return {
      content: [{ type: 'text', text: JSON.stringify(result) }],
      ...(result.ok ? {} : { isError: true })
    };
  });

  return server;
}
