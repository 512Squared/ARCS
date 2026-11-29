# Command contracts

A contract is keyed by a stable command name. Names start with a lowercase ASCII letter and contain up to 128 lowercase letters, digits, or underscores. ARCS reserves `describe_commands`.

| Field | Purpose |
| --- | --- |
| `summary` | Public guidance about when to use the command and what it returns |
| `effect` | `read` or `write`, available to caller policy |
| `status` | `active` or `deprecated`. Deprecated commands remain callable subject to policy. |
| `modelFacing` | Explicit approval for exposure through model-facing adapters |
| `inputSchema` | JSON Schema 2020-12 object schema for the command context |

The HTTP envelope has a required `command` string and optional `context` and `options` objects that default to empty objects. Context is application input. Options are client-controlled execution hints and the reference core passes them through to the handler. Handler input also includes the trusted caller supplied by the adapter. The reference implementation validates inputs and treats results as application-defined JSON.

```json
{
  "command": "create_task",
  "context": { "title": "Read the architecture" },
  "options": {}
}
```

Success uses `{ "ok": true, "result": ... }`. Failure uses `{ "ok": false, "error": { "code": "...", "message": "..." } }`. Schema validation can include an `issues` array with paths and messages. Clients should branch on the error code. A discovery call returns `result.commands` with names, summaries, lifecycle status, effects, and input schemas appropriate to the caller.

Add an optional field when the old input can keep its meaning. When a change breaks existing inputs or behavior, introduce a new command name and mark the old one deprecated. Remove deprecated commands only after the application's migration window.
