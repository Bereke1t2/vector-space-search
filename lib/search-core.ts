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
