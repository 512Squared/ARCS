# Design principles

1. **Define application commands once.** The registry owns names, input schemas, lifecycle metadata, and model exposure. Keep transport projections derived from it.
2. **Reflect capabilities at runtime.** A client can ask the server what is available to its caller. Apply the authorization decision during execution too, because a client can send commands directly or keep stale discovery results.
3. **Keep communication stable.** HTTP sends a command name, command input, and shared execution options. The same dispatcher can accept input from a different transport.
4. **Make effects and lifecycle explicit.** Label reads and writes for policy and document deprecation. Breaking changes can coexist under new command names until consumers migrate.
5. **Audit the registry.** Compile schemas and verify that every command has a handler and every registered handler has a contract. Run the audit as part of build verification.
6. **Recover deliberately from drift.** On `UNKNOWN_COMMAND` or `INVALID_CONTEXT`, refresh discovery once. Retry only when the new contract resolves the mismatch and the operation is safe to repeat, or the application provides idempotency. Treat permission changes as a reason to stop when the command is absent from the refreshed view.

## Client recovery example

Start the [HTTP task manager](../README.md#try-the-task-manager) and run `node examples/task-manager/recovery-demo.js` from the repository root. The client simulates an older request that includes an obsolete `includeCompleted` field. On a contract-related rejection it requests `describe_commands` once, checks that `list_tasks` is discoverable as a read, and validates the corrected empty context against the refreshed schema before retrying.

The example uses an application-specific mapping from “list all tasks” to an empty context. Discovery can describe the current interface. The client still needs to know how to translate its intent into that interface.
