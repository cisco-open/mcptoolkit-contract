# `merge` (planned)

A merge command is planned but is not implemented in the current CLI. It would combine MCP contracts or generated subsets according to an explicit merge policy.

Before implementing, the contract must define:

- Whether inputs are MCP Description documents or split subsets
- Conflict resolution for server metadata and capability identity
- Duplicate tool, prompt, and resource behavior
- Protocol-version and selector handling
- Deterministic output ordering
- Preview/dry-run behavior
- Exit codes and partial-write guarantees

A dedicated design is required before this page represents a runnable command.
