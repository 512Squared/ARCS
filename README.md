# ARCS

**Authoritative Reflective Command Surface**

[![CI](https://github.com/512Squared/ARCS/actions/workflows/ci.yml/badge.svg)](https://github.com/512Squared/ARCS/actions/workflows/ci.yml)

ARCS is an architectural pattern and runnable Node.js reference implementation for applications that serve both software clients and AI agents. Define each operation once as a command contract and a handler. The server uses that contract to validate calls and describe the capabilities available to each caller.

```mermaid
flowchart LR
    Client["Software client"] <--> HTTP["HTTP command endpoint"]
    Host["MCP host"] <--> MCP["MCP tools"]
    HTTP <--> Surface["Discover or execute"]
    MCP <--> Surface
    Surface --> Registry["Command contracts"]
    Surface --> Policy["Caller authorization"]
    Surface --> Handlers["Application handlers"]
```

The HTTP discovery command and MCP tool list draw from the same registry. Both adapters send calls through the same dispatcher. MCP tools also require explicit model-facing opt-in.

## What changes when you add a command?

If an application describes operations separately in its REST routes, client schemas, documentation, and AI tool definitions, adding a command such as `complete_task` requires coordinating all of those representations. A later change to the task ID type repeats that work.

| Step | Separately maintained interfaces | ARCS |
| --- | --- | --- |
| Add the operation | Write the handler and wire each interface that exposes it. | Register the handler and its contract under one command name. |
| Define accepted input | Keep endpoint validation, the client's schema, and the AI tool schema aligned. | Define the input once. The dispatcher validates it and the adapters derive discoverable schemas where caller policy allows. |
| Change the input | Update each representation and its consumers. | Update the authoritative contract. Clients can rediscover it, and breaking changes still need a migration path. |

ARCS suits applications where operations and runtime capability discovery are central. Resource-oriented HTTP endpoints can coexist with it, especially where cacheable reads or conditional requests are useful.

## Define a command

A command pairs an input schema and metadata with a handler. This example exposes a read to callers with the `reader` role and opts it into model-facing adapters.

```js
import { createCommandSurface } from './src/index.js';

const surface = createCommandSurface({
  contracts: {
    get_version: {
      summary: 'Return the application version.',
      effect: 'read',
      status: 'active',
      modelFacing: true,
      inputSchema: { type: 'object', additionalProperties: false }
    }
  },
  handlers: {
    get_version: () => ({ version: '1.0.0' })
  },
  authorize: ({ effect }, caller) => effect === 'read' && caller?.role === 'reader'
});

const result = await surface.execute({ command: 'get_version' }, { role: 'reader' });
console.log(result);
```

## Try the task manager

Requires Node.js 22 or later. The example keeps tasks in memory and runs locally without credentials.

```sh
npm ci
npm run example:http
```

In a second terminal, use `curl.exe` on Windows or `curl` on macOS and Linux.

```sh
curl -s http://127.0.0.1:3000/command --json '{"command":"describe_commands","context":{},"options":{}}'
curl -s http://127.0.0.1:3000/command --json '{"command":"create_task","context":{"title":"Read the architecture"},"options":{}}'
curl -s http://127.0.0.1:3000/command --json '{"command":"list_tasks","context":{},"options":{}}'
```

With that server still running, `node examples/task-manager/recovery-demo.js` shows a client receiving a validation error, refreshing discovery, and retrying a read once with a corrected request.

For MCP, configure a compatible host to launch `node` with the absolute path to `examples/task-manager/mcp.js` as its argument. `count_tasks` is available to the HTTP client and omitted from MCP. Each example process has its own in-memory state.

Run `npm run audit:commands` and `npm test` to verify the registry and exercise the HTTP and MCP paths.

## Read the design

- [Architecture](docs/Architecture.md)
- [Command contracts](docs/CommandContracts.md)
- [Design principles](docs/DesignPrinciples.md)
- [Origins in Lingua Farm](docs/Origins.md)
- [Comparison with MCP](docs/ComparisonWithMCP.md)
- [Security and deployment](docs/Security.md)
- [Contributing](CONTRIBUTING.md)

The architecture grew out of Lingua Farm. This standalone implementation and documentation were developed with AI assistance. Released under [Apache-2.0](LICENSE).
