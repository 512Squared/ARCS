# Origins

ARCS grew out of Lingua Farm, an AI-assisted language-learning application. Its browser and GPT connector needed to invoke a growing set of operations. An operation could be described in routing, handlers, validation, connector definitions, and documentation. Changing a required field or retiring a capability meant finding every representation and keeping them aligned.

Lingua Farm consolidated product operations behind one command endpoint and introduced a common envelope containing `command`, `context`, and `options`. It collected contracts in a registry and let clients ask for the capabilities available to their caller. An audit helped maintain correspondence between contracts and handlers. The external connector received a smaller set of commands with concise guidance.

The experience suggests a more general application design. Represent each operation as a named command with a server-owned contract. Let transport adapters expose capabilities appropriate to each caller. Validate a call against that same contract before execution. The task manager demonstrates those ideas with new code and synthetic data.
