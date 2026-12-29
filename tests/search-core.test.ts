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
  scoreBM25,
  stem,
  suggestTerms,
  tokenize,
} from "../lib/search-core.ts"
import { createStopwordSet, isStopword } from "../lib/stopwords.ts"

test("related word forms share a stem", () => {
  for (const [a, b] of [
    ["running", "run"],
    ["studies", "study"],
    ["studied", "study"],
    ["making", "make"],
    ["documents", "document"],
    ["classes", "class"],
    ["falling", "fall"],
    ["happily", "happy"],
    ["movement", "move"],
  ]) {
    assert.equal(stem(a), stem(b), `${a} / ${b}`)
  }
})

test("short words are not cut down to nothing", () => {
  for (const word of ["string", "king", "red", "bus", "class", "analysis"]) {
    assert.equal(stem(word), word)
  }
})

test("contractions are treated as stopwords", () => {
  assert.deepEqual(preprocessText("Don't panic"), ["panic"])
  assert.deepEqual(preprocessText("Don\u2019t panic"), ["panic"])
})

test("custom stopwords can extend defaults", () => {
  const custom = createStopwordSet(["Vector"])
  assert.equal(isStopword("vector", custom), true)
  assert.equal(isStopword("retrieval", custom), false)
  assert.deepEqual(preprocessText("Vector retrieval", custom), ["retrieval"])
})

test("non-Latin text is kept", () => {
  assert.deepEqual(tokenize("ሰላም ዓለም! café"), ["ሰላም", "ዓለም", "café"])
})

test("a term in every document still has weight", () => {
  const idf = calculateIDF({ a: new Set(["vector", "rare"]), b: new Set(["vector"]) }, 2)
  assert.ok(idf.vector > 0)
  assert.ok(idf.rare > idf.vector)
})

test("words that match object properties are counted normally", () => {
  assert.equal(calculateTF(["constructor", "constructor"]).constructor as unknown, 2)
})

test("a single document can be found", () => {
  const tokens = preprocessText("vector search engine")
  const idf = calculateIDF({ a: new Set(tokens) }, 1)
  const doc = calculateTFIDF(calculateTF(tokens), idf)
  const query = calculateTFIDF(calculateTF(preprocessText("vector")), idf)
  assert.ok(cosineSimilarity(query, calculateMagnitude(query), doc, calculateMagnitude(doc)) > 0)
})

test("cosine similarity returns 0 for zero magnitude vectors", () => {
  assert.equal(cosineSimilarity({}, 0, { a: 1 }, 1), 0)
  assert.equal(cosineSimilarity({ a: 1 }, 1, {}, 0), 0)
})

test("highlighting finds whole words by stem", () => {
  const text = "Several studies ran; understudy did not."
  assert.deepEqual(
    findMatches(text, preprocessText("study")).map((m) => text.slice(m.start, m.end)),
    ["studies"],
  )
})

test("highlighting merges overlapping term and phrase matches", () => {
  const text = "The vector space model represents text."
  const matches = findMatches(text, preprocessText("vector"), ["vector space"])
  assert.deepEqual(
    matches.map((m) => text.slice(m.start, m.end)),
    ["vector space"],
  )
})

test("snippet window centers around the first match", () => {
  const window = extractSnippetWindow(1000, [{ start: 500, end: 510 }], 200)
  assert.equal(window.end - window.start, 200)
  assert.equal(window.hasLeadingEllipsis, true)
  assert.equal(window.hasTrailingEllipsis, true)
  assert.ok(window.start <= 500 && window.end >= 510)
})

test("query parser extracts phrases, required terms, and excluded terms", () => {
  const parsed = parseQuery('"vector space" +retrieval -audio ranking')
  assert.deepEqual(parsed.phrases, ["vector space"])
  assert.deepEqual(parsed.requiredTerms, ["retrieval"])
  assert.deepEqual(parsed.excludedTerms, ["audio"])
  assert.ok(parsed.terms.includes(stem("vector")))
  assert.ok(parsed.terms.includes(stem("space")))
  assert.ok(parsed.terms.includes(stem("retrieval")))
  assert.ok(parsed.terms.includes(stem("ranking")))
  assert.ok(!parsed.terms.includes(stem("audio")))
})

test("BM25 IDF is positive and decreases for common terms", () => {
  const rare = calculateBM25IDF(10, 1)
  const common = calculateBM25IDF(10, 9)
  assert.ok(rare > common)
  assert.ok(common > 0)
  assert.equal(calculateBM25IDF(0, 0), 0)
})

test("BM25 ranks documents with higher matching frequency higher", () => {
  const df = new Map([["vector", 2]])
  const low = scoreBM25(["vector"], { vector: 1 }, 10, 10, df, 2)
  const high = scoreBM25(["vector"], { vector: 4 }, 10, 10, df, 2)
  assert.ok(high.score > low.score)
  assert.ok(high.contributions.vector > low.contributions.vector)
})

test("average document length handles empty collections", () => {
  assert.equal(calculateAverageDocLength({}), 0)
  assert.equal(calculateAverageDocLength({ a: { tokenCount: 10 }, b: { tokenCount: 20 } }), 15)
})

test("rankDocuments supports TF-IDF, BM25, filters, and maxResults", () => {
  const model = buildModel({
    d1: { name: "ir.txt", type: "text/plain", content: "Information retrieval systems index documents for search." },
    d2: { name: "vsm.txt", type: "text/plain", content: "The vector space model uses vector weights and tf-idf retrieval." },
    d3: { name: "audio.txt", type: "text/plain", content: "Speech recognition and audio retrieval in NLP." },
  })

  const tfidf = rankDocuments(model, "vector space", { model: "tfidf" })
  assert.equal(tfidf[0].docId, "d2")

  const bm25 = rankDocuments(model, "vector retrieval", { model: "bm25", maxResults: 2 })
  assert.equal(bm25[0].docId, "d2")
  assert.ok(bm25.length <= 2)

  const excluded = rankDocuments(model, "retrieval -audio")
  assert.ok(excluded.every((r) => r.docId !== "d3"))

  const phrased = rankDocuments(model, '"vector space"')
  assert.deepEqual(
    phrased.map((r) => r.docId),
    ["d2"],
  )
})

test("corpus stats reports counts and top IDF terms", () => {
  const model = buildModel({
    a: { name: "a.txt", type: "text/plain", content: "vector search engine" },
    b: { name: "b.txt", type: "text/plain", content: "vector model ranking" },
  })
  const stats = getCorpusStats(model, 3)
  assert.equal(stats.documentCount, 2)
  assert.equal(stats.totalTokens, 6)
  assert.equal(stats.avgDocLength, 3)
  assert.equal(stats.topTerms.length, 3)
  assert.ok(stats.topTerms[0].idf >= stats.topTerms[2].idf)
})

test("levenshteinDistance and suggestTerms handle typos and prefixes", () => {
  assert.equal(levenshteinDistance("vector", "vector"), 0)
  assert.equal(levenshteinDistance("vectr", "vector"), 1)
  assert.equal(levenshteinDistance("", "abc"), 3)

  const suggestions = suggestTerms("vectr", ["vector", "space", "model"])
  assert.deepEqual(suggestions, ["vector"])

  const prefixes = suggestTerms("retri", ["retrieval", "ranking", "vector"])
  assert.deepEqual(prefixes, ["retrieval"])
})
