# Contributing to ARCS

Issues and pull requests are welcome for architecture questions, documentation corrections, reproducible bugs, and improvements to the reference implementation. For a substantial change to the command model or public contracts, open an issue first and explain the problem the change addresses.

## Verify your changes

Use Node.js 22 or later and run these commands from the repository root.

```sh
npm ci
npm run audit:commands
npm test
```

Keep command schemas in the registry and derive transport descriptions from those contracts. If a change affects discovery, authorization, validation, or a transport, cover the affected path with a focused test. Include the behavior change, any effect on existing callers, and the checks you ran in the pull request. Use synthetic data in examples and bug reports.

See the [architecture](docs/Architecture.md), [command contracts](docs/CommandContracts.md), and [security and deployment guide](docs/Security.md) for the current design.
