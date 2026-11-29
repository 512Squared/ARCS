# Origins

## The browser gained a second kind of client

ARCS grew out of Lingua Farm, an AI-assisted language-learning application. Its early API used REST-style endpoints to serve the browser. When a GPT connector became another client, the application also had to explain which operations the connector could invoke and which inputs each operation expected. The connector needed to choose an operation at runtime, where the browser could follow a path defined in its own code.

As operations accumulated, a single change could touch the handler, route, input validation, GPT command description, and developer documentation. Adding or removing a required field meant finding the copies of that decision. Each could be internally consistent and still disagree with the others. The redesign centered on where the contract lived and which components had authority to change it.

## The application became the source of command contracts

Lingua Farm consolidated product operations behind one command endpoint with a stable envelope containing `command`, `context`, and `options`. Input requirements and lifecycle metadata lived in a registry owned by the server. The stable envelope allowed operations to evolve while clients continued to use the same way of making a call.

The `describe_commands` command made the registry visible at runtime. The GPT connector could discover the operations available to it and use a smaller, model-facing view of the application. If a command name or input shape became stale, the client could refresh its view and decide whether a corrected call was possible. A bounded retry kept recovery deliberate and made an unresolved mismatch visible.

Lingua Farm also built an audit that discovers handlers and generates router wiring. The public reference keeps registration explicit and audits the correspondence between handler and contract maps. This makes it possible to follow how a command enters the system in a small example.

## MCP provided a second way to expose the same contracts

MCP offered a natural test of the architecture. MCP specifies how a host lists and calls tools. ARCS already had command discovery, schemas, and execution policy at the application boundary. An adapter could project the authorized, model-facing contracts as MCP tools and send tool calls through the same dispatcher as HTTP. Adding a model-facing command could then make it available to MCP without maintaining a separate catalog. See the [MCP comparison](ComparisonWithMCP.md).

## The pattern became a standalone reference

The public reference uses a small task manager to make the architecture easy to inspect. It retains the authoritative registry, runtime discovery, command audit, and shared execution path. The examples demonstrate HTTP, MCP, and [client recovery after contract drift](DesignPrinciples.md#client-recovery-example) with independent code and synthetic data. Lingua Farm remains the application that motivated the design.
