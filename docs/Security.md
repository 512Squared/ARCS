# Security and deployment

ARCS applies application-supplied authorization and input contracts at the command boundary. The application establishes the caller's identity, defines who can use each command, and controls which resources a call can read or change.

## What ARCS enforces

| Control | Behavior |
| --- | --- |
| Command registration | Startup compiles the input schemas and fails when definitions are invalid or contracts and handlers do not match. The command audit checks these same conditions. |
| Authorization | Discovery filters commands using the application's `authorize` callback. Execution makes a fresh decision before invoking a handler and requires an explicit `true`. The callback receives command metadata and the caller supplied by the adapter. |
| Model exposure | The MCP adapter requires `modelFacing: true` as well as caller authorization for both tool listing and direct calls. The HTTP adapter uses the general command surface and applies caller authorization. |
| Input validation | The dispatcher checks the envelope and validates `context` against the registered JSON Schema before invoking the handler. It checks that `options` is an object and passes its contents through as client input. |
| Error disclosure | The dispatcher returns the same `UNKNOWN_COMMAND` error for absent and unavailable commands. Unexpected execution failures return a generic `INTERNAL_ERROR`. Authorized callers can receive schema validation details. |
| HTTP request limits | The HTTP adapter accepts `POST` with UTF-8 JSON on the configured path, rejects requests when `resolveCaller` returns no caller, and enforces a configurable body limit of 64 KiB by default. It sets `Cache-Control: no-store` on responses. |

The `read` and `write` labels give application policy a way to distinguish operations. The application determines permissions from those labels and command names. Handler results are application-defined JSON. Treat discoverable summaries and schemas as information you are willing to share with everyone authorized to use the command.

## What the application handles

**Authenticate at the transport boundary.** Resolve HTTP callers from verified credentials or sessions. Pass a verified principal to ARCS and derive roles, scopes, and tenant membership from trusted sources. Treat values in `context`, `options`, model arguments, and unverified headers as client input. The supplied MCP adapter binds a caller to a server instance. A remote or multi-user integration needs to bind a trusted principal to the appropriate session or request and account for session expiry and permission changes.

**Authorize the target resource.** Use the command policy to decide whether a caller may attempt an operation, then check ownership, tenant boundaries, or other resource permissions where the handler accesses state. For example, a caller may have permission to run `complete_task`, while the handler must still verify that the task ID belongs to a workspace the caller can edit. Apply these checks within the relevant transaction when they depend on mutable state. Return only the fields that caller is allowed to see.

**Control agent-initiated actions.** Expose only the commands the integration needs and scope the agent's principal accordingly. Put any required user confirmation for consequential writes in a trusted application or host flow. Tool descriptions and model-generated arguments carry no authority to approve an action.

**Protect the deployed service.** Configure HTTPS, request timeouts, rate and concurrency limits, and any browser protections required by your authentication design. In the handlers, use storage and service credentials with scoped privileges and keep secrets out of schemas, tool arguments, responses, and logs. Record security-relevant decisions and handler failures with enough context to investigate them, while redacting credentials and sensitive payloads.

**Design writes for failure and retries.** Use transactions and idempotency where operations can be replayed or fail partway through. Client rediscovery can refresh a stale contract. Before repeating a write, establish that it is safe to repeat or that the application can recognize the same operation and avoid duplicating its effects.

## Example scope

The HTTP task manager binds to `127.0.0.1`, checks the expected Host header, and rejects requests carrying an Origin header. Requests that pass those checks are assigned the example editor role. The MCP demo assigns the editor role to its local stdio server. Both examples are intended for local use with in-memory data. Supply deployment-specific identity and policy before exposing these adapters to other users.

See the [architecture](Architecture.md), [command contracts](CommandContracts.md), and [MCP integration](ComparisonWithMCP.md) for the underlying interfaces.
