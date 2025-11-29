# Changelog

All notable changes to this project are documented in this file.

## [1.1.0] - 2025-11-30

### Added
- Okapi BM25 ranking model alongside TF-IDF cosine similarity, with selectable ranking toggle and per-term contribution scores.
- Query parser supporting `"exact phrases"`, `+required` terms, and `-excluded` terms.
- Modular `lib/types.ts`, `lib/stopwords.ts`, `lib/format.ts`, and `lib/samples.ts` modules.
- Built-in **Load Sample Docs** action, **Export JSON** for search results, **Export Stats**, and **Clear Index** controls.
