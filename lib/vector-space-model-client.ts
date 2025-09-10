// Vector Space Model implementation for client-side processing
import * as pdfjs from "pdfjs-dist"
import { csvToText, detectMimeType, jsonToText, stripMarkup } from "./format"
import { MODEL_VERSION, buildModel, getCorpusStats, rankDocuments, suggestTerms } from "./search-core"
import type {
  CorpusStats,
  DocumentInput,
  ExportedIndex,
  ModelData,
  SearchOptions,
  SearchResult,
} from "./types"

// Bump the version when stemming or scoring changes, so old saved indexes are ignored
const STORAGE_KEY = "vectorSpaceModelData.v2"

// Global variable to store model data
export let modelData: ModelData | null = null

const isBrowser = (): boolean => typeof window !== "undefined" && typeof localStorage !== "undefined"

const persistModel = (model: ModelData | null): void => {
  if (!isBrowser()) return
  try {
    if (model) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(model))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  } catch (error) {
    console.warn("Failed to update model data in localStorage:", error)
  }
}

const readFileAsText = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => resolve((e.target?.result as string) ?? "")
    reader.onerror = () => reject(new Error(`Failed to read "${file.name}"`))
    reader.readAsText(file)
  })

// Extract text from different file types
export const extractTextFromFile = async (file: File): Promise<string> => {
  const mimeType = detectMimeType(file.name, file.type)

  if (mimeType === "text/plain" || mimeType === "text/markdown") {
    return readFileAsText(file)
  }

  if (mimeType === "application/pdf") {
    try {
      if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`
      }

      const arrayBuffer = await file.arrayBuffer()
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise

      let text = ""
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const content = await page.getTextContent()
        const pageText = content.items.map((item: any) => item.str).join(" ")
        text += pageText + "\n"
      }

      return text
    } catch (error) {
      console.error("Error extracting text from PDF:", error)
      throw new Error("Failed to extract text from PDF")
    }
  }

  if (
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimeType === "application/msword"
  ) {
    try {
      // Simplified fallback extraction; a dedicated DOCX parser can replace this later
      const arrayBuffer = await file.arrayBuffer()
      const text = new TextDecoder("utf-8").decode(arrayBuffer)
      return stripMarkup(text)
    } catch (error) {
      console.error("Error extracting text from Word document:", error)
      throw new Error("Failed to extract text from Word document")
    }
  }

  if (mimeType === "text/csv") {
    return csvToText(await readFileAsText(file))
  }

  if (mimeType === "application/json") {
    try {
      return jsonToText(await readFileAsText(file))
    } catch {
      throw new Error("Invalid JSON file")
    }
  }

  if (mimeType === "text/html" || mimeType === "application/xml" || mimeType === "text/xml") {
    return stripMarkup(await readFileAsText(file))
  }

  return readFileAsText(file)
}

// Process documents and build the vector space model
export const processDocumentsClient = async (documents: Record<string, DocumentInput>): Promise<ModelData> => {
  const model = buildModel(documents)
  modelData = model
  persistModel(model)
  return model
}

// Search documents using the vector space model or BM25
export const searchDocumentsClient = (query: string, options: SearchOptions = {}): SearchResult[] => {
  if (!modelData) {
    throw new Error("No documents have been processed. Please process documents first.")
  }
  return rankDocuments(modelData, query, options)
}

// Suggest close terms from the current index vocabulary
export const getQuerySuggestions = (query: string, maxSuggestions = 5): string[] => {
  if (!modelData) return []
  return suggestTerms(query, modelData.terms, maxSuggestions)
}

// Summarize corpus statistics for the active model
export const getCorpusSummary = (topLimit = 30): CorpusStats | null => {
  if (!modelData) return null
  return getCorpusStats(modelData, topLimit)
}

// Remove a single document from the active model and rebuild weights
export const removeDocumentFromModel = (docId: string): ModelData | null => {
  if (!modelData || !Object.hasOwn(modelData.documents, docId)) return modelData
  const remaining: Record<string, DocumentInput> = {}
  for (const [id, doc] of Object.entries(modelData.documents)) {
    if (id !== docId) {
      remaining[id] = { name: doc.name, content: doc.content, type: doc.type }
    }
  }
  if (Object.keys(remaining).length === 0) {
    clearModelData()
    return null
  }
  const rebuilt = buildModel(remaining)
  modelData = rebuilt
  persistModel(rebuilt)
  return rebuilt
}

// Clear the active model from memory and localStorage
export const clearModelData = (): void => {
  modelData = null
  persistModel(null)
}

// Export lightweight metadata and statistics for the current index
export const exportModelIndex = (): ExportedIndex | null => {
  if (!modelData) return null
  const documents: ExportedIndex["documents"] = {}
  for (const [docId, doc] of Object.entries(modelData.documents)) {
    documents[docId] = {
      name: doc.name,
      type: doc.type,
      tokenCount: doc.tokenCount ?? Object.values(doc.tf).reduce((a, b) => a + b, 0),
      uniqueTerms: Object.keys(doc.tf).length,
    }
  }
  return {
    exportedAt: new Date().toISOString(),
    version: modelData.version ?? MODEL_VERSION,
    stats: getCorpusStats(modelData),
    documents,
  }
}

// Try to load model data from localStorage on initialization (browser only)
if (isBrowser()) {
  try {
    const storedData = localStorage.getItem(STORAGE_KEY)
    if (storedData) {
      const parsed = JSON.parse(storedData) as ModelData
      if (parsed && typeof parsed === "object" && parsed.documents && parsed.idf) {
        modelData = parsed

// Simple stemming function (Porter stemming algorithm simplified)
const stem = (word: string): string => {
  // Very basic stemming rules
  if (word.endsWith("ing")) return word.slice(0, -3)
  if (word.endsWith("ly")) return word.slice(0, -2)
  if (word.endsWith("ed")) return word.slice(0, -2)
  if (word.endsWith("s")) return word.slice(0, -1)
  if (word.endsWith("ment")) return word.slice(0, -4)
  if (word.endsWith("ness")) return word.slice(0, -4)
  return word
}

// Preprocess text: tokenize, remove stopwords, and stem
const preprocessText = (text: string): string[] => {
  const tokens = tokenize(text)
  return tokens.filter((token) => !STOPWORDS.has(token) && token.length > 1).map((token) => stem(token))
}

// Calculate term frequency for a document
const calculateTF = (tokens: string[]): Record<string, number> => {
  const tf: Record<string, number> = {}

  // Count occurrences of each term
  tokens.forEach((token) => {
    tf[token] = (tf[token] || 0) + 1
  })

  return tf
}

// Calculate inverse document frequency
const calculateIDF = (documentTerms: Record<string, Set<string>>, totalDocs: number): Record<string, number> => {
  const idf: Record<string, number> = {}
  const allTerms = new Set<string>()

  // Collect all unique terms
  Object.values(documentTerms).forEach((terms) => {
    terms.forEach((term) => allTerms.add(term))
  })

  // Calculate IDF for each term
  allTerms.forEach((term) => {
    let docsWithTerm = 0

    Object.values(documentTerms).forEach((terms) => {
      if (terms.has(term)) {
        docsWithTerm++
      }
    })

    // IDF formula: log(totalDocs / docsWithTerm)
    idf[term] = Math.log(totalDocs / docsWithTerm)
  })

  return idf
}

// Calculate TF-IDF weights
const calculateTFIDF = (tf: Record<string, number>, idf: Record<string, number>): Record<string, number> => {
  const tfidf: Record<string, number> = {}

  Object.keys(tf).forEach((term) => {
    if (idf[term] !== undefined) {
      tfidf[term] = tf[term] * idf[term]
    }
  })

  return tfidf
}

// Calculate vector magnitude (for cosine similarity)
const calculateMagnitude = (vector: Record<string, number>): number => {
  return Math.sqrt(Object.values(vector).reduce((sum, value) => sum + value * value, 0))
}

// Process documents and build the vector space model
export const processDocumentsClient = async (
  documents: Record<string, { name: string; content: string; type: string }>,
): Promise<void> => {
  // Initialize model data
  const model: ModelData = {
    documents: {},
    idf: {},
    terms: [],
  }

  // Step 1: Preprocess documents and calculate term frequencies
  const documentTerms: Record<string, Set<string>> = {}

  Object.entries(documents).forEach(([docId, doc]) => {
    const tokens = preprocessText(doc.content)
    const tf = calculateTF(tokens)
    const uniqueTerms = new Set(tokens)

    documentTerms[docId] = uniqueTerms

    model.documents[docId] = {
      name: doc.name,
      content: doc.content,
      type: doc.type,
      tf,
      tfidf: {}, // Will be calculated later
      vector: {}, // Will be calculated later
      magnitude: 0, // Will be calculated later
    }
  })

  // Step 2: Calculate IDF
  model.idf = calculateIDF(documentTerms, Object.keys(documents).length)
  model.terms = Object.keys(model.idf)

  // Step 3: Calculate TF-IDF weights and document vectors
  Object.entries(model.documents).forEach(([docId, doc]) => {
    doc.tfidf = calculateTFIDF(doc.tf, model.idf)
    doc.vector = { ...doc.tfidf } // Vector is the same as TF-IDF weights
    doc.magnitude = calculateMagnitude(doc.vector)
  })

  // Store model data
  modelData = model

  // Optionally store in localStorage for persistence
  try {
    localStorage.setItem("vectorSpaceModelData", JSON.stringify(model))
  } catch (error) {
    console.warn("Failed to store model data in localStorage:", error)
  }
}

// Calculate cosine similarity between two vectors
const cosineSimilarity = (
  vectorA: Record<string, number>,
  magnitudeA: number,
  vectorB: Record<string, number>,
  magnitudeB: number,
): number => {
  // If either vector has zero magnitude, similarity is 0
  if (magnitudeA === 0 || magnitudeB === 0) return 0

  // Calculate dot product
  let dotProduct = 0
  Object.keys(vectorA).forEach((term) => {
    if (vectorB[term]) {
      dotProduct += vectorA[term] * vectorB[term]
    }
  })

  // Calculate cosine similarity
  return dotProduct / (magnitudeA * magnitudeB)
}

// Search documents using the vector space model
export const searchDocumentsClient = (query: string): any[] => {
  if (!modelData) {
    throw new Error("No documents have been processed. Please process documents first.")
  }

  // Preprocess query
  const queryTokens = preprocessText(query)

  // Calculate query term frequency
  const queryTF = calculateTF(queryTokens)

  // Calculate query TF-IDF weights
  const queryTFIDF = calculateTFIDF(queryTF, modelData.idf)

  // Calculate query vector magnitude
  const queryMagnitude = calculateMagnitude(queryTFIDF)

  // Calculate similarity between query and each document
  const results = Object.entries(modelData.documents).map(([docId, doc]) => {
    const similarity = cosineSimilarity(queryTFIDF, queryMagnitude, doc.vector, doc.magnitude)

    // Find matching terms between query and document
    const matchingTerms = queryTokens.filter((term) => doc.tf[term] > 0)

    return {
      docId,
      document: {
        name: doc.name,
        content: doc.content,
        type: doc.type,
      },
      similarity,
      queryTerms: queryTokens,
      matchingTerms,
    }
  })

  // Sort results by similarity (descending)
  return results.filter((result) => result.similarity > 0).sort((a, b) => b.similarity - a.similarity)
}

// Try to load model data from localStorage on initialization
try {
  const storedData = localStorage.getItem("vectorSpaceModelData")
  if (storedData) {
    modelData = JSON.parse(storedData)
  }
} catch (error) {
  console.warn("Failed to load model data from localStorage:", error)
}
