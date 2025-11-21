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

The Vector Space Model represents documents and queries as vectors in a high-dimensional space, where each dimension corresponds to a term in the vocabulary. This allows for:

1. **Mathematical representation** of documents and queries
2. **Similarity calculation** between documents and queries
3. **Ranked retrieval** based on relevance scores

### Key Concepts

1. **Term Frequency (TF)**:
   - Measures how frequently a term occurs in a document
   - Formula: TF(t,d) = Number of times term t appears in document d

2. **Inverse Document Frequency (IDF)**:
   - Measures how important a term is across all documents
   - Formula: IDF(t) = log(Total number of documents / Number of documents containing term t)

3. **TF-IDF Weight**:
   - Combines TF and IDF to give importance to terms that are frequent in a document but rare across all documents
   - Formula: TF-IDF(t,d) = TF(t,d) × IDF(t)

4. **Cosine Similarity**:
   - Measures the similarity between two vectors (documents or queries)
   - Formula: cos(θ) = (A·B) / (||A|| × ||B||)
   - Where A·B is the dot product and ||A||, ||B|| are the magnitudes

## Project Setup

### Prerequisites

- Node.js (version 16.x or higher)
- npm or yarn package manager

### Installation

1. **Clone the repository**:

\`\`\`bash
git clone https://github.com/yourusername/vector-space-search.git
cd vector-space-search
\`\`\`

## Example Documents

The project includes example documents in the `examples` folder that you can use to test the search engine:

- `sample1.txt`: Information about Information Retrieval Systems
- `sample2.txt`: Information about the Vector Space Model
- `sample3.txt`: Information about Natural Language Processing

These sample documents can be used to quickly test the functionality of the search engine without having to create your own test files.
