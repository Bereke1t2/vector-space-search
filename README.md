# Vector Space Model Search Engine

An interactive client-side search engine that implements both the **Vector Space Model (TF-IDF + cosine similarity)** and **Okapi BM25** for information retrieval. Upload documents in multiple formats (or load the built-in samples), inspect corpus statistics, and run ranked searches with highlighted snippets and query operators.

## Features

- **Multiple File Format Support**
  - Plain text (`.txt`) and Markdown (`.md`, `.markdown`)
  - PDF documents (`.pdf`) via `pdfjs-dist`
  - Word documents (`.doc`, `.docx`) — simplified text extraction
  - CSV (`.csv`), JSON (`.json`), HTML (`.html`, `.htm`), and XML (`.xml`)
  - Extension-based MIME fallback when browsers report an empty or generic type
  - Safe HTML/XML stripping that drops `<script>`, `<style>`, and comments and decodes entities

- **Text Processing & Indexing**
  - Unicode-aware tokenization with smart-quote normalization and contraction handling
  - Modular English stopword list (`lib/stopwords.ts`)
  - Consistent suffix stemming for documents and queries
  - Smoothed TF-IDF weighting (`log(1 + N / df)`) so single-document corpora stay searchable
  - Prototype-safe term frequency maps (`Object.create(null)`)
  - Browser-safe `localStorage` index persistence (`vectorSpaceModelData.v2`)

- **Search & Ranking**
  - Switchable ranking models: **TF-IDF Cosine Similarity** and **Okapi BM25**
  - Query operators: `"exact phrases"`, `+required` terms, and `-excluded` terms
  - Adjustable result limit (Top 5/10/25/50), minimum score threshold, and snippet length
  - Centered excerpt highlighting for both stemmed terms and exact phrases
  - Per-term score contributions shown on each result card
  - "Did you mean?" vocabulary suggestions (prefix and Levenshtein distance) on empty results
  - One-click JSON export for both search results and corpus statistics

- **User Interface**
  - Drag-and-drop file upload, direct text input, and one-click sample document loader
  - Word and character counts on uploaded document cards
  - Statistics dashboard with document count, unique terms, total tokens, average length, and top IDF terms
  - Light and dark theme toggle
  - Keyboard shortcuts (`Enter` to search, `Escape` to clear)

## How It Works

1. **Term Frequency (TF)**: Counts occurrences of each stemmed term within a document.
2. **Inverse Document Frequency (IDF)**:
   - TF-IDF: `IDF(t) = log(1 + N / df(t))`
   - BM25: `IDF(t) = log(1 + (N - df(t) + 0.5) / (df(t) + 0.5))`
3. **TF-IDF Weight**: `TF-IDF(t, d) = TF(t, d) × IDF(t)`
4. **Cosine Similarity**: `cos(θ) = (A · B) / (||A|| × ||B||)`
5. **BM25**: Combines saturated term frequency with document-length normalization (`k1 = 1.5`, `b = 0.75`).

## Getting Started

### Prerequisites

- Node.js 22.6+ recommended for running TypeScript unit tests directly with `node --test` (Node 18+ for running the Next.js app)
- npm

### Installation & Development

```bash
npm install
npm run dev
```

### Testing & Build

```bash
npm test
npm run build
```

## Project Structure

- `app/` — Next.js App Router layout, styles, and main search UI (`app/page.tsx`)
- `components/` — Reusable UI components (`highlighted-text.tsx`, `document-card.tsx`, `search-stats.tsx`, `theme-toggle.tsx`, `theme-provider.tsx`, and `ui/`)
- `lib/types.ts` — Shared TypeScript interfaces for indexing, queries, and search results
- `lib/stopwords.ts` — English stopword list and customization helpers
- `lib/search-core.ts` — Pure tokenization, stemming, TF-IDF, BM25, query parsing, snippet windowing, suggestions, and ranking
- `lib/format.ts` — MIME detection, HTML/XML/CSV/JSON helpers, word counts, and JSON export formatting
- `lib/samples.ts` — Built-in sample documents matching `examples/`
- `lib/vector-space-model-client.ts` — Browser file extraction, model lifecycle, and `localStorage` persistence
- `tests/` — Unit tests (`search-core.test.ts`, `format.test.ts`)
- `examples/` — Sample text documents (`sample1.txt`, `sample2.txt`, `sample3.txt`)

## Example Queries

- `information retrieval`
- `"vector space" model`
- `+retrieval -audio`
- `natural language processing`

## License

MIT — see [LICENSE](LICENSE).
