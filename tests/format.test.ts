import assert from "node:assert/strict"
import { test } from "node:test"
import {
  countWords,
  csvToText,
  decodeHtmlEntities,
  detectMimeType,
  formatBytes,
  formatFileTypeLabel,
  formatScore,
  jsonToText,
  normalizeTextDocName,
  serializeSearchResults,
  stripMarkup,
} from "../lib/format.ts"
import { SAMPLE_DOCUMENTS } from "../lib/samples.ts"

test("detectMimeType falls back to file extension when browser omits type", () => {
  assert.equal(detectMimeType("notes.md", ""), "text/markdown")
