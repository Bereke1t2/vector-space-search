// Formatting, file-type detection, and markup extraction helpers

import type { SearchResult } from "./types.ts"

const EXTENSION_MIME_MAP: Record<string, string> = {
  txt: "text/plain",
  md: "text/markdown",
  markdown: "text/markdown",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  csv: "text/csv",
  json: "application/json",
  html: "text/html",
  htm: "text/html",
  xml: "application/xml",
}

const HTML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
}

/** Resolve a MIME type using the browser-reported value with extension fallback. */
export const detectMimeType = (fileName: string, reportedType = ""): string => {
  const trimmed = reportedType.trim().toLowerCase()
  if (trimmed && trimmed !== "application/octet-stream") {
    return trimmed
  }
  const dotIndex = fileName.lastIndexOf(".")
  if (dotIndex === -1 || dotIndex === fileName.length - 1) {
    return trimmed || "text/plain"
  }
  const ext = fileName.slice(dotIndex + 1).toLowerCase()
  return EXTENSION_MIME_MAP[ext] ?? trimmed ?? "text/plain"
}

/** Return a short human-readable label for a MIME type. */
export const formatFileTypeLabel = (mimeType: string): string => {
  if (!mimeType) return "text"
  if (mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "docx"
  if (mimeType === "application/msword") return "doc"
  const parts = mimeType.split("/")
  return parts[1] || parts[0] || "text"
}

/** Decode common named and numeric HTML entities. */
export const decodeHtmlEntities = (input: string): string =>
  input
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39);/gi, (entity) => HTML_ENTITIES[entity.toLowerCase()] ?? entity)
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

/** Strip script/style blocks and markup tags from HTML or XML text. */
export const stripMarkup = (markup: string): string => {
  const withoutBlocks = markup
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
  const stripped = withoutBlocks.replace(/<[^>]*>/g, " ")
  return decodeHtmlEntities(stripped).replace(/\s+/g, " ").trim()
}

/** Convert CSV content into space-separated searchable text. */
export const csvToText = (csv: string): string =>
  csv
    .replace(/\r?\n/g, " ")
    .replace(/,/g, " ")
    .replace(/"/g, " ")
    .replace(/\s+/g, " ")
    .trim()

/** Convert JSON text into a readable string, throwing on malformed JSON. */
export const jsonToText = (raw: string): string => {
  const parsed = JSON.parse(raw)
  return JSON.stringify(parsed, null, 2)
}

/** Count whitespace-delimited words in a string. */
export const countWords = (text: string): number => {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

/** Format a numeric relevance score to a fixed precision string. */
export const formatScore = (score: number, digits = 4): string => {
  if (!Number.isFinite(score)) return (0).toFixed(digits)
  return score.toFixed(digits)
}

/** Format a byte size into a readable string (B, KB, MB, GB). */
export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B"
  const units = ["B", "KB", "MB", "GB"]
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / Math.pow(1024, exponent)
  return exponent === 0 ? `${Math.round(value)} B` : `${value.toFixed(1)} ${units[exponent]}`
}

/** Normalize a user-supplied text document name to end with .txt. */
export const normalizeTextDocName = (rawName: string, fallbackIndex: number): string => {
  const cleaned = rawName.trim().replace(/[\\/:*?"<>|]+/g, "-")
  if (!cleaned) return `Document-${fallbackIndex}.txt`
  return /\.[a-z0-9]+$/i.test(cleaned) ? cleaned : `${cleaned}.txt`
}

/** Serialize search results into a clean exportable JSON document. */
export const serializeSearchResults = (query: string, results: SearchResult[]): string =>
  JSON.stringify(
    {
      query,
      totalResults: results.length,
      model: results[0]?.model ?? "tfidf",
      results: results.map((result, index) => ({
        rank: index + 1,
        docId: result.docId,
        name: result.document.name,
        type: result.document.type,
        score: Number(result.similarity.toFixed(6)),
        matchingTerms: result.matchingTerms,
        termContributions: result.termContributions,
      })),
    },
    null,
    2,
  )
