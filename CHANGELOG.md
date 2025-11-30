# Changelog

All notable changes to this project are documented in this file.

## [1.1.0] - 2025-11-30

### Added
- Okapi BM25 ranking model alongside TF-IDF cosine similarity, with selectable ranking toggle and per-term contribution scores.
- Query parser supporting `"exact phrases"`, `+required` terms, and `-excluded` terms.
- Modular `lib/types.ts`, `lib/stopwords.ts`, `lib/format.ts`, and `lib/samples.ts` modules.
- Built-in **Load Sample Docs** action, **Export JSON** for search results, **Export Stats**, and **Clear Index** controls.
- Result limit (`Top 5/10/25/50`), minimum score filter, and configurable snippet length.
- "Did you mean?" vocabulary suggestions using prefix matching and Levenshtein distance when queries return no matches.
- Extracted `components/document-card.tsx` and `components/search-stats.tsx` components.
- Average document length card on the Statistics tab and word/character counts on uploaded document cards.
- Markdown (`.md`, `.markdown`) support with extension-based MIME fallback detection.
- Expanded unit test suites in `tests/search-core.test.ts` and `tests/format.test.ts`.
- Documented workflow, coding standards, and testing guidelines in `CONTRIBUTING.md`.

### Changed
- Extracted pure text processing and scoring logic into `lib/search-core.ts`.
- Switched IDF to smoothed `log(1 + N / df)` so terms present in every document retain non-zero weight.
- Versioned `localStorage` persistence key to `vectorSpaceModelData.v2` and guarded access for SSR safety.
- Upgraded `stripMarkup` to remove `<script>`, `<style>`, and comment blocks and decode common HTML entities.
- Improved `HighlightedText` to highlight merged term and phrase ranges within centered snippet windows.
- Updated `README.md` with BM25 formulas, query syntax, testing instructions, and project layout.

### Fixed
- Fixed stale closure bug in drag-and-drop file uploads by using functional state updates in `processFiles`.
- Fixed prototype property collisions in term frequency maps by using `Object.create(null)` and `Object.hasOwn`.
- Fixed `components/theme-provider.tsx` `ThemeProviderProps` import compatibility with `next-themes`.
- Added `pdfjs-dist` webpack alias (`canvas = false`) in `next.config.mjs` to keep browser builds clean.
- Added accessible labels on icon-only remove and clear buttons and keyboard `Escape` clearing on search.
