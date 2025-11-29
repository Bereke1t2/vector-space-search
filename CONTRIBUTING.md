# Contributing to Vector Space Model Search Engine

Thank you for considering contributing to the Vector Space Model Search Engine! This document outlines the process for contributing to the project and how to get started.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Pull Request Process](#pull-request-process)
- [Coding Standards](#coding-standards)
- [Testing](#testing)
- [Documentation](#documentation)

## Code of Conduct

Be respectful, constructive, and considerate in issues, discussions, and pull requests.

## Getting Started

### Prerequisites

- Node.js (22.6+ recommended to run `npm test` directly with native TypeScript execution)
- npm
- Git

### Setting Up the Development Environment

1. Fork the repository on GitHub.
2. Clone your fork locally:
   ```bash
   git clone https://github.com/YOUR-USERNAME/vector-space-search.git
   cd vector-space-search
   ```
3. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```

## Development Workflow

1. Create a feature or fix branch from `main`.
2. Keep core retrieval logic pure and framework-free inside `lib/search-core.ts`, `lib/stopwords.ts`, and `lib/format.ts`.
3. Add or update unit tests in `tests/` for any new parsing, scoring, or formatting behavior.
4. Run `npm test` and `npm run build` before opening a pull request.

## Pull Request Process

- Keep pull requests focused and concise.
- Describe the problem, approach, and any scoring or storage-schema changes (bump `MODEL_VERSION` and `STORAGE_KEY` if indexed data changes).
- Note how you tested your changes.

## Coding Standards

- Follow the repository's TypeScript strict-mode settings and functional component style.
- Use `Object.create(null)` or `Map` for arbitrary term dictionaries so words like `constructor` or `toString` cannot collide with object prototypes.
- Guard browser-only globals (`window`, `localStorage`) so modules stay safe during SSR and testing.
- Include accessible `aria-label` attributes on icon-only buttons.

## Testing

Unit tests use Node's built-in test runner:

```bash
npm test
```

## Documentation

When adding ranking modes, query syntax, or supported file formats, update `README.md` and `CHANGELOG.md` in the same change.
