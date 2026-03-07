# Coding Guidelines

Claude must follow these principles.

## Simplicity First

Avoid complex architecture.

Prefer simple functions over abstractions.

## Security

Never store raw license keys.

Always hash:

- license keys
- device IDs

## API Design

APIs must be:

- small
- predictable
- versionable

## Performance

Avoid unnecessary database queries.

Cache verification results when possible.

## Extension Constraints

Never add code that uploads screenshots.