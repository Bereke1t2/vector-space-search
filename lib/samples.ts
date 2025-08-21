// Built-in sample documents matching the files in examples/

import type { SampleDocument } from "./types.ts"

export const SAMPLE_DOCUMENTS: readonly SampleDocument[] = [
  {
    id: "sample-ir-systems",
    name: "sample1.txt",
    type: "text/plain",
    content: [
      "# Information Retrieval Systems",
      "",
      "Information retrieval (IR) is the process of obtaining information system resources that are relevant to an information need from a collection of those resources. Searches can be based on full-text or other content-based indexing.",
      "",
