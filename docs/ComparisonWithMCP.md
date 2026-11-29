# Comparison with MCP

ARCS organizes an application's command contracts, policy, and dispatch. MCP defines how a host discovers and invokes tools across a protocol boundary. An application can use ARCS behind an MCP server and expose the same underlying commands through HTTP.

| Concern | ARCS reference | MCP tool integration |
| --- | --- | --- |
| Discovery | Caller-filtered projection of the contract registry | `tools/list` returns tool descriptions and JSON Schemas |
| Invocation | A named command passes through authorization, validation, and dispatch | `tools/call` carries the tool name and arguments |
| Exposure | Each command explicitly opts into model-facing adapters | The server advertises the tools capability and selects the tools it exposes |
| Scope | Application commands and their contracts | Host-server protocol with tools and other primitives |

The stdio adapter maps `tools/list` to model-facing discovery and `tools/call` to model-facing execution. Both paths apply caller policy. The example binds a local caller to the server instance. MCP hosts and remote deployments can supply additional consent and authentication controls appropriate to their environment. See the [MCP tools specification](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
