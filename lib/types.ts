// Shared type definitions for the vector space search engine

export type RankingModel = "tfidf" | "bm25"

export type DocumentInput = {
  name: string
  content: string
  type: string
}

export type DocumentData = {
  name: string
  content: string
  type: string
  tokenCount: number
  tf: Record<string, number>
  tfidf: Record<string, number>
  vector: Record<string, number>
  magnitude: number
}

export type ModelData = {
  version: number
  documents: Record<string, DocumentData>
  idf: Record<string, number>
  terms: string[]
  avgDocLength: number
}

export type ParsedQuery = {
  raw: string
  terms: string[]
  requiredTerms: string[]
  excludedTerms: string[]
  phrases: string[]
}

export type SearchOptions = {
  model?: RankingModel
  minScore?: number
  maxResults?: number
  k1?: number
  b?: number
}

export type SearchResult = {
  docId: string
  document: DocumentInput
  similarity: number
  model: RankingModel
  queryTerms: string[]
  matchingTerms: string[]
  termContributions: Record<string, number>
}

export type MatchRange = {
  start: number
  end: number
}

export type SnippetWindow = {
  start: number
  end: number
  hasLeadingEllipsis: boolean
  hasTrailingEllipsis: boolean
}

export type TermStat = {
  term: string
  idf: number
  documentFrequency: number
}

export type CorpusStats = {
  documentCount: number
  uniqueTerms: number
  totalTokens: number
  avgDocLength: number
  topTerms: TermStat[]
}

export type SampleDocument = {
  id: string
  name: string
  type: string
  content: string
}

export type ExportedIndex = {
  exportedAt: string
  version: number
  stats: CorpusStats
  documents: Record<
    string,
    {
      name: string
      type: string
      tokenCount: number
      uniqueTerms: number
    }
  >
}
