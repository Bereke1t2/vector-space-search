// Pure text processing and scoring for the vector space model

import { STOPWORDS, isStopword } from "./stopwords.ts"
import type {
  CorpusStats,
  DocumentData,
  DocumentInput,
  MatchRange,
  ModelData,
  ParsedQuery,
  RankingModel,
  SearchOptions,
  SearchResult,
  SnippetWindow,
  TermStat,
} from "./types.ts"

export const MODEL_VERSION = 2

export const DEFAULT_BM25_K1 = 1.5
export const DEFAULT_BM25_B = 0.75

const WORD_PATTERN = /[\p{L}\p{M}\p{N}_]+(?:'[\p{L}\p{M}]+)*/gu
const MATCH_PATTERN = /[\p{L}\p{M}\p{N}_]+(?:['\u2018\u2019][\p{L}\p{M}]+)*/gu

// Tokenize text into lowercase words. Unicode-aware so non-Latin scripts are kept,
// and contractions stay whole so they can match the stopword list.
export const tokenize = (text: string): string[] =>
  text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .match(WORD_PATTERN) ?? []

const hasVowel = (s: string): boolean => /[aeiouy]/.test(s)

// "runn" -> "run", but keep natural doubles such as "fall" and "pass"
const undouble = (s: string): string => (/([^aeioulsz])\1$/.test(s) ? s.slice(0, -1) : s)

// Small suffix stemmer. Both documents and queries go through it, so the result
// only has to be consistent, not a real word.
export const stem = (word: string): string => {
  let w = word.replace(/'s$/, "")
  if (w.length <= 3 || !/^[a-z]+$/.test(w)) return w

  if (w.endsWith("sses")) w = w.slice(0, -2)
  else if (w.endsWith("ies")) w = w.length > 4 ? w.slice(0, -3) + "y" : w.slice(0, -1)
  else if (/[^su]s$/.test(w) && !w.endsWith("is")) w = w.slice(0, -1)

  if (w.endsWith("ied") && w.length > 4) w = w.slice(0, -3) + "y"
  else {
    for (const suffix of ["ing", "ed"]) {
      const base = w.slice(0, -suffix.length)
      if (w.endsWith(suffix) && base.length >= 3 && hasVowel(base)) {
        w = undouble(base)
        break
      }
    }
  }

  if (w.endsWith("ily") && w.length > 4) w = w.slice(0, -3) + "y"
  else {
    for (const suffix of ["ness", "ment", "ly"]) {
      if (w.endsWith(suffix) && w.length - suffix.length >= 4) {
        w = w.slice(0, -suffix.length)
        break
      }
    }
  }

  // "make" and "making" should share a stem
  return w.length > 3 && w.endsWith("e") ? w.slice(0, -1) : w
}

// Preprocess text: tokenize, remove stopwords, and stem
export const preprocessText = (text: string, stopwords: ReadonlySet<string> = STOPWORDS): string[] =>
  tokenize(text)
    .filter((token) => !isStopword(token, stopwords) && token.length > 1)
    .map(stem)

// Parse a query string supporting "exact phrases", +required terms, and -excluded terms
export const parseQuery = (query: string, stopwords: ReadonlySet<string> = STOPWORDS): ParsedQuery => {
  const phrases: string[] = []
  const requiredTerms: string[] = []
  const excludedTerms: string[] = []
  const regularTerms: string[] = []

  const withoutPhrases = query.replace(/"([^"]+)"/g, (_, phrase: string) => {
    const cleaned = phrase.trim().toLowerCase()
    if (cleaned) {
      phrases.push(cleaned)
      regularTerms.push(...preprocessText(cleaned, stopwords))
    }
    return " "
  })

  for (const rawPart of withoutPhrases.split(/\s+/)) {
    const part = rawPart.trim()
    if (!part) continue

    if (part.startsWith("+") && part.length > 1) {
      const stems = preprocessText(part.slice(1), stopwords)
      requiredTerms.push(...stems)
      regularTerms.push(...stems)
    } else if (part.startsWith("-") && part.length > 1) {
      excludedTerms.push(...preprocessText(part.slice(1), stopwords))
    } else {
      regularTerms.push(...preprocessText(part, stopwords))
    }
  }

  const excludedSet = new Set(excludedTerms)
  const terms = Array.from(new Set(regularTerms)).filter((term) => !excludedSet.has(term))

  return {
    raw: query,
    terms,
    requiredTerms: Array.from(new Set(requiredTerms)),
    excludedTerms: Array.from(excludedSet),
    phrases: Array.from(new Set(phrases)),
  }
}

// Find the words in a text whose stem is one of the given search terms, plus any exact phrases
export const findMatches = (text: string, terms: string[], phrases: string[] = []): MatchRange[] => {
  const wanted = new Set(terms)
  const matches: MatchRange[] = []

  for (const m of text.matchAll(MATCH_PATTERN)) {
    if (preprocessText(m[0]).some((term) => wanted.has(term))) {
      matches.push({ start: m.index!, end: m.index! + m[0].length })
    }
  }

  if (phrases.length > 0) {
    const lowerText = text.toLowerCase()
    for (const phrase of phrases) {
      const target = phrase.toLowerCase()
      if (!target) continue
      let offset = 0
      while (offset < lowerText.length) {
        const index = lowerText.indexOf(target, offset)
        if (index === -1) break
        matches.push({ start: index, end: index + target.length })
        offset = index + target.length
      }
    }
  }

  if (matches.length <= 1) return matches

  matches.sort((a, b) => a.start - b.start || b.end - a.end)
  const merged: MatchRange[] = [matches[0]]
  for (let i = 1; i < matches.length; i++) {
    const current = matches[i]
    const last = merged[merged.length - 1]
    if (current.start <= last.end) {
      last.end = Math.max(last.end, current.end)
    } else {
      merged.push(current)
    }
  }

  return merged
}

// Compute a snippet window centered on the first match within maxLength characters
export const extractSnippetWindow = (textLength: number, matches: MatchRange[], maxLength = 300): SnippetWindow => {
  if (textLength <= 0 || maxLength <= 0) {
    return { start: 0, end: 0, hasLeadingEllipsis: false, hasTrailingEllipsis: false }
  }
  const safeMax = Math.min(maxLength, textLength)
  const center = matches.length ? Math.floor((matches[0].start + matches[0].end) / 2) : 0
  const start = Math.max(0, Math.min(center - Math.floor(safeMax / 2), textLength - safeMax))
  const end = Math.min(textLength, start + safeMax)

  return {
    start,
    end,
    hasLeadingEllipsis: start > 0,
    hasTrailingEllipsis: end < textLength,
  }
}

// Calculate term frequency for a document
export const calculateTF = (tokens: string[]): Record<string, number> => {
  const tf: Record<string, number> = Object.create(null)

  tokens.forEach((token) => {
    tf[token] = (tf[token] || 0) + 1
  })

  return tf
}

// Calculate smoothed inverse document frequency: log(1 + N / df).
// Plain log(N / df) is 0 for a term found in every document, which made
// single-document collections impossible to search.
export const calculateIDF = (documentTerms: Record<string, Set<string>>, totalDocs: number): Record<string, number> => {
  const df = new Map<string, number>()
  Object.values(documentTerms).forEach((terms) => {
    terms.forEach((term) => df.set(term, (df.get(term) ?? 0) + 1))
  })

  const idf: Record<string, number> = Object.create(null)
  df.forEach((count, term) => {
    idf[term] = Math.log(1 + totalDocs / count)
  })
  return idf
}

// Calculate BM25 IDF: log(1 + (N - df + 0.5) / (df + 0.5))
export const calculateBM25IDF = (totalDocs: number, docFreq: number): number => {
  if (totalDocs <= 0 || docFreq <= 0) return 0
  return Math.log(1 + (totalDocs - docFreq + 0.5) / (docFreq + 0.5))
}

// Calculate average document length across a collection
export const calculateAverageDocLength = (documents: Record<string, { tokenCount: number }>): number => {
  const values = Object.values(documents)
  if (values.length === 0) return 0
  const total = values.reduce((sum, doc) => sum + doc.tokenCount, 0)
  return total / values.length
}

// Calculate TF-IDF weights
export const calculateTFIDF = (tf: Record<string, number>, idf: Record<string, number>): Record<string, number> => {
  const tfidf: Record<string, number> = Object.create(null)

  Object.keys(tf).forEach((term) => {
    if (Object.hasOwn(idf, term)) {
      tfidf[term] = tf[term] * idf[term]
    }
  })

  return tfidf
}

// Calculate vector magnitude (for cosine similarity)
export const calculateMagnitude = (vector: Record<string, number>): number => {
  return Math.sqrt(Object.values(vector).reduce((sum, value) => sum + value * value, 0))
}

// Calculate cosine similarity between two vectors
export const cosineSimilarity = (
  vectorA: Record<string, number>,
  magnitudeA: number,
  vectorB: Record<string, number>,
  magnitudeB: number,
): number => {
  if (magnitudeA === 0 || magnitudeB === 0) return 0

  let dotProduct = 0
  Object.keys(vectorA).forEach((term) => {
    if (Object.hasOwn(vectorB, term)) {
      dotProduct += vectorA[term] * vectorB[term]
    }
  })

  return dotProduct / (magnitudeA * magnitudeB)
}

// Score a document against query terms using Okapi BM25
export const scoreBM25 = (
  queryTerms: string[],
  docTF: Record<string, number>,
  docLength: number,
  avgDocLength: number,
  docFrequencies: Map<string, number>,
  totalDocs: number,
  k1 = DEFAULT_BM25_K1,
  b = DEFAULT_BM25_B,
): { score: number; contributions: Record<string, number> } => {
  const contributions: Record<string, number> = Object.create(null)
  if (totalDocs <= 0 || avgDocLength <= 0 || queryTerms.length === 0) {
    return { score: 0, contributions }
  }

  let totalScore = 0
  for (const term of queryTerms) {
    const tf = Object.hasOwn(docTF, term) ? docTF[term] : 0
    if (tf <= 0) continue

    const df = docFrequencies.get(term) ?? 0
    const idf = calculateBM25IDF(totalDocs, df)
    const lengthNorm = 1 - b + b * (docLength / avgDocLength)
    const termScore = idf * ((tf * (k1 + 1)) / (tf + k1 * lengthNorm))
    contributions[term] = termScore
    totalScore += termScore
  }

  return { score: totalScore, contributions }
}

// Build a complete ModelData index from input documents
export const buildModel = (documents: Record<string, DocumentInput>): ModelData => {
  const model: ModelData = {
    version: MODEL_VERSION,
    documents: {},
    idf: {},
    terms: [],
    avgDocLength: 0,
  }

  const documentTerms: Record<string, Set<string>> = {}

  Object.entries(documents).forEach(([docId, doc]) => {
    const tokens = preprocessText(doc.content)
    const tf = calculateTF(tokens)
    documentTerms[docId] = new Set(tokens)

    model.documents[docId] = {
      name: doc.name,
      content: doc.content,
      type: doc.type,
      tokenCount: tokens.length,
      tf,
      tfidf: {},
      vector: {},
      magnitude: 0,
    }
  })

  model.idf = calculateIDF(documentTerms, Object.keys(documents).length)
  model.terms = Object.keys(model.idf)
  model.avgDocLength = calculateAverageDocLength(model.documents)

  Object.values(model.documents).forEach((doc: DocumentData) => {
    doc.tfidf = calculateTFIDF(doc.tf, model.idf)
    doc.vector = { ...doc.tfidf }
    doc.magnitude = calculateMagnitude(doc.vector)
  })

  return model
}

// Count document frequency for every term in a model
export const getDocumentFrequencies = (model: ModelData): Map<string, number> => {
  const df = new Map<string, number>()
  Object.values(model.documents).forEach((doc) => {
    Object.keys(doc.tf).forEach((term) => {
      df.set(term, (df.get(term) ?? 0) + 1)
    })
  })
  return df
}

// Compute summary statistics for an indexed corpus
export const getCorpusStats = (model: ModelData, topLimit = 30): CorpusStats => {
  const docs = Object.values(model.documents)
  const documentFrequencies = getDocumentFrequencies(model)
  const totalTokens = docs.reduce(
    (sum, doc) => sum + (doc.tokenCount ?? Object.values(doc.tf).reduce((a, b) => a + b, 0)),
    0,
  )
  const avgDocLength = docs.length > 0 ? totalTokens / docs.length : 0

  const topTerms: TermStat[] = Object.entries(model.idf)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, Math.max(0, topLimit))
    .map(([term, idf]) => ({
      term,
      idf,
      documentFrequency: documentFrequencies.get(term) ?? 0,
    }))

  return {
    documentCount: docs.length,
    uniqueTerms: Object.keys(model.idf).length,
    totalTokens,
    avgDocLength,
    topTerms,
  }
}

// Compute Levenshtein edit distance between two short strings
export const levenshteinDistance = (a: string, b: string): number => {
  if (a === b) return 0
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length

  const prev = new Array<number>(b.length + 1)
  const curr = new Array<number>(b.length + 1)

  for (let j = 0; j <= b.length; j++) prev[j] = j

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]
  }

  return prev[b.length]
}

// Suggest close vocabulary terms for a query that yielded few or no results
export const suggestTerms = (query: string, vocabulary: string[], maxSuggestions = 5): string[] => {
  const queryTerms = Array.from(new Set(preprocessText(query)))
  if (queryTerms.length === 0 || vocabulary.length === 0) return []

  const vocabSet = new Set(vocabulary)
  const candidates = new Map<string, number>()

  for (const term of queryTerms) {
    if (vocabSet.has(term)) continue
    const maxDist = term.length <= 4 ? 1 : 2

    for (const candidate of vocabulary) {
      if (Math.abs(candidate.length - term.length) > maxDist && !candidate.startsWith(term)) continue
      const distance = candidate.startsWith(term) ? 0.5 : levenshteinDistance(term, candidate)
      if (distance <= maxDist) {
        const existing = candidates.get(candidate)
        if (existing === undefined || distance < existing) {
          candidates.set(candidate, distance)
        }
      }
    }
  }

  return Array.from(candidates.entries())
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
    .slice(0, Math.max(0, maxSuggestions))
    .map(([term]) => term)
}

// Rank documents in a model using TF-IDF cosine similarity or Okapi BM25
export const rankDocuments = (model: ModelData, query: string, options: SearchOptions = {}): SearchResult[] => {
  const rankingModel: RankingModel = options.model ?? "tfidf"
  const minScore = options.minScore ?? 0
  const maxResults = options.maxResults
  const k1 = options.k1 ?? DEFAULT_BM25_K1
  const b = options.b ?? DEFAULT_BM25_B

  const parsed = parseQuery(query)
  if (parsed.terms.length === 0 && parsed.phrases.length === 0) return []

  const totalDocs = Object.keys(model.documents).length
  if (totalDocs === 0) return []

  const queryTF = calculateTF(parsed.terms)
  const queryTFIDF = calculateTFIDF(queryTF, model.idf)
  const queryMagnitude = calculateMagnitude(queryTFIDF)
  const docFrequencies = rankingModel === "bm25" ? getDocumentFrequencies(model) : new Map<string, number>()
  const avgDocLength =
    model.avgDocLength > 0
      ? model.avgDocLength
      : Object.values(model.documents).reduce(
          (sum, doc) => sum + (doc.tokenCount ?? Object.values(doc.tf).reduce((a, c) => a + c, 0)),
          0,
        ) / totalDocs

  const results: SearchResult[] = []

  for (const [docId, doc] of Object.entries(model.documents)) {
    const lowerContent = doc.content.toLowerCase()

    if (parsed.requiredTerms.some((term) => !(Object.hasOwn(doc.tf, term) && doc.tf[term] > 0))) {
      continue
    }
    if (parsed.excludedTerms.some((term) => Object.hasOwn(doc.tf, term) && doc.tf[term] > 0)) {
      continue
    }
    if (parsed.phrases.some((phrase) => !lowerContent.includes(phrase))) {
      continue
    }

    const matchingTerms = parsed.terms.filter((term) => Object.hasOwn(doc.tf, term) && doc.tf[term] > 0)
    const docLength = doc.tokenCount ?? Object.values(doc.tf).reduce((sum, count) => sum + count, 0)

    let similarity = 0
    const termContributions: Record<string, number> = Object.create(null)

    if (rankingModel === "bm25") {
      const bm25 = scoreBM25(parsed.terms, doc.tf, docLength, avgDocLength, docFrequencies, totalDocs, k1, b)
      similarity = bm25.score
      Object.assign(termContributions, bm25.contributions)
    } else {
      similarity = cosineSimilarity(queryTFIDF, queryMagnitude, doc.vector, doc.magnitude)
      const denom = queryMagnitude * doc.magnitude
      if (denom > 0) {
        for (const term of matchingTerms) {
          if (Object.hasOwn(queryTFIDF, term) && Object.hasOwn(doc.vector, term)) {
            termContributions[term] = (queryTFIDF[term] * doc.vector[term]) / denom
          }
        }
      }
    }

    if (similarity <= 0 || similarity < minScore) continue

    results.push({
      docId,
      document: {
        name: doc.name,
        content: doc.content,
        type: doc.type,
      },
      similarity,
      model: rankingModel,
      queryTerms: parsed.terms,
      matchingTerms,
      termContributions,
    })
  }

  results.sort((a, b) => b.similarity - a.similarity || a.document.name.localeCompare(b.document.name))

  if (typeof maxResults === "number" && maxResults > 0) {
    return results.slice(0, maxResults)
  }

  return results
}
