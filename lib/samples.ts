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
      "Information retrieval is the science of searching for information in a document, searching for documents themselves, and also searching for the metadata that describes data, and for databases of texts, images or sounds.",
      "",
      "Automated information retrieval systems are used to reduce what has been called information overload. An IR system is a software system that provides access to books, journals and other documents; stores and manages those documents. Web search engines are the most visible IR applications.",
    ].join("\n"),
  },
  {
    id: "sample-vector-space-model",
    name: "sample2.txt",
    type: "text/plain",
    content: [
      "# Vector Space Model",
      "",
      "The vector space model (VSM) is an algebraic model for representing text documents as vectors of identifiers, such as index terms. It is used in information filtering, information retrieval, indexing and relevancy rankings.",
      "",
      "In the vector space model, documents and queries are represented as vectors in a high-dimensional space, where each dimension corresponds to a separate term. If a term occurs in the document, its value in the vector is non-zero.",
      "",
      "Several different ways of computing these values, also known as term weights, have been developed. One of the best known schemes is tf-idf weighting (term frequency–inverse document frequency).",
    ].join("\n"),
  },
  {
    id: "sample-nlp",
    name: "sample3.txt",
    type: "text/plain",
    content: [
      "# Natural Language Processing",
      "",
      "Natural language processing (NLP) is a subfield of linguistics, computer science, and artificial intelligence concerned with the interactions between computers and human language, in particular how to program computers to process and analyze large amounts of natural language data.",
      "",
      'The goal is a computer capable of "understanding" the contents of documents, including the contextual nuances of the language within them. The technology can then accurately extract information and insights contained in the documents as well as categorize and organize the documents themselves.',
      "",
      "Challenges in natural language processing frequently involve speech recognition, natural language understanding, and natural language generation.",
    ].join("\n"),
  },
]
