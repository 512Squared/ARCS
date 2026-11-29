# ARCS

**Authoritative Reflective Command Surface**

ARCS is an architectural pattern and runnable Node.js reference implementation for applications that expose the same operations to software clients and AI agents. The application defines each command's input contract once. Runtime discovery, validation, and transport adapters use that definition.

A REST API can expose a stable resource interface and still accumulate duplication when the same operation is described in endpoint schemas, client code, documentation, and AI tool definitions. ARCS addresses that coordination problem at the application boundary. Use it where operations and capability discovery are central. Resource-oriented HTTP APIs can coexist with it.

## Try the task manager

Requires Node.js 22 or later. The example keeps tasks in memory and runs locally without credentials.

```sh
npm ci
npm run audit:commands
npm test
npm run example:http
```

In a second terminal, use `curl.exe` on Windows or `curl` on macOS and Linux.

```sh
curl -s http://127.0.0.1:3000/command --json '{"command":"describe_commands","context":{},"options":{}}'
curl -s http://127.0.0.1:3000/command --json '{"command":"create_task","context":{"title":"Read the architecture"},"options":{}}'
curl -s http://127.0.0.1:3000/command --json '{"command":"list_tasks","context":{},"options":{}}'
```

For MCP, configure a compatible host to launch `node` with the absolute path to `examples/task-manager/mcp.js` as its argument. The stdio server exposes the same task commands from the same registry. `count_tasks` is available to the HTTP client and is omitted from MCP. Each example process has its own in-memory state.

## Read the design

- [Origins](docs/Origins.md)
- [Design principles](docs/DesignPrinciples.md)
- [Architecture](docs/Architecture.md)
- [Command contracts](docs/CommandContracts.md)
- [Comparison with MCP](docs/ComparisonWithMCP.md)
- [Security and deployment](docs/Security.md)

The architecture grew out of Lingua Farm. This standalone implementation and documentation were developed with AI assistance. Released under [Apache-2.0](LICENSE).
