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
  assert.equal(detectMimeType("data.csv", "application/octet-stream"), "text/csv")
  assert.equal(detectMimeType("page.html", ""), "text/html")
  assert.equal(detectMimeType("doc.txt", "text/plain"), "text/plain")
  assert.equal(detectMimeType("README", ""), "text/plain")
})

test("formatFileTypeLabel returns compact labels", () => {
  assert.equal(
    formatFileTypeLabel("application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    "docx",
  )
  assert.equal(formatFileTypeLabel("application/msword"), "doc")
  assert.equal(formatFileTypeLabel("text/markdown"), "markdown")
  assert.equal(formatFileTypeLabel(""), "text")
})

test("decodeHtmlEntities decodes named and numeric entities", () => {
  assert.equal(decodeHtmlEntities("A &amp; B &lt; C &quot;D&#39; &#x21;"), "A & B < C \"D' !")
})

test("stripMarkup removes scripts, styles, comments, and tags", () => {
  const html = "<html><head><style>body{color:red}</style></head><body><!--hi--><script>alert(1)</script><p>Hello &amp; world</p></body></html>"
  assert.equal(stripMarkup(html), "Hello & world")
})

test("csvToText and jsonToText normalize structured inputs", () => {
  assert.equal(csvToText('name,role\n"Ada",engineer'), "name role Ada engineer")
  assert.equal(jsonToText('{"a":1}'), '{\n  "a": 1\n}')
  assert.throws(() => jsonToText("{bad"))
})

test("countWords, formatScore, and formatBytes handle edge cases", () => {
  assert.equal(countWords(""), 0)
  assert.equal(countWords("  one   two\nthree "), 3)
  assert.equal(formatScore(0.5), "0.5000")
  assert.equal(formatScore(Number.NaN, 2), "0.00")
  assert.equal(formatBytes(0), "0 B")
  assert.equal(formatBytes(512), "512 B")
  assert.equal(formatBytes(2048), "2.0 KB")
})

test("normalizeTextDocName sanitizes characters and appends .txt", () => {
  assert.equal(normalizeTextDocName("", 3), "Document-3.txt")
  assert.equal(normalizeTextDocName("my notes", 1), "my notes.txt")
  assert.equal(normalizeTextDocName("report.md", 1), "report.md")
  assert.equal(normalizeTextDocName("a/b:c", 1), "a-b-c.txt")
})

test("serializeSearchResults produces valid structured JSON", () => {
  const json = serializeSearchResults("vector", [
    {
      docId: "doc-1",
      document: { name: "sample.txt", content: "vector space", type: "text/plain" },
      similarity: 0.87654321,
      model: "bm25",
      queryTerms: ["vector"],
      matchingTerms: ["vector"],
      termContributions: { vector: 0.87654321 },
    },
  ])
  const parsed = JSON.parse(json)
  assert.equal(parsed.query, "vector")
  assert.equal(parsed.totalResults, 1)
  assert.equal(parsed.model, "bm25")
  assert.equal(parsed.results[0].rank, 1)
  assert.equal(parsed.results[0].score, 0.876543)
})

test("built-in sample documents are populated", () => {
  assert.equal(SAMPLE_DOCUMENTS.length, 3)
  for (const sample of SAMPLE_DOCUMENTS) {
    assert.ok(sample.name.endsWith(".txt"))
    assert.ok(sample.content.length > 100)
  }
})
