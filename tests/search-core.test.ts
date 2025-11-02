import assert from "node:assert/strict"
import { test } from "node:test"
import {
  buildModel,
  calculateAverageDocLength,
  calculateBM25IDF,
  calculateIDF,
  calculateMagnitude,
  calculateTF,
  calculateTFIDF,
  cosineSimilarity,
  extractSnippetWindow,
  findMatches,
  getCorpusStats,
  levenshteinDistance,
  parseQuery,
  preprocessText,
  rankDocuments,
