# Architecture

```mermaid
flowchart LR
    Client[Software client] --> HTTP[HTTP adapter]
    Host[MCP host] --> MCP[MCP adapter]
    HTTP --> Surface[Command surface]
    MCP --> Surface
    Surface --> Registry[Compiled contract registry]
    Surface --> Policy[Caller authorization]
    Surface --> Handlers[Application handlers]
    Audit[Contract audit] --> Registry
```

At startup ARCS joins the contract and handler maps by command name and compiles each input schema. Startup fails when the audit finds an invalid schema, a contract without a handler, or a handler without a contract. Handler changes enter the system through this same registration path.

For discovery, ARCS projects contract metadata for commands the caller is authorized to use. The MCP adapter additionally requires explicit model exposure. For execution, ARCS checks the envelope, command and caller policy, then validates the input against the compiled schema before invoking the handler. Unknown and unavailable commands share an error code so the public response reveals no distinction. HTTP and MCP map the dispatcher result to their own response conventions.

The transport supplies caller identity through trusted application configuration or a verified session. Resource-level permission checks belong with domain state and transactions in the handler. The example trusts local command-line HTTP requests and a locally launched MCP process. An application hosting the adapter for multiple users must supply real authentication and manage persistence, concurrency, operational logging, and idempotency as its domain requires.

ARCS adds a generic command envelope in exchange for reducing duplicated operation definitions. HTTP resource semantics such as cacheable GETs and conditional requests remain useful for conventional resource APIs. Use separate resource endpoints where those semantics matter.
