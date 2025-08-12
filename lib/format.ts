// Formatting, file-type detection, and markup extraction helpers

import type { SearchResult } from "./types.ts"

const EXTENSION_MIME_MAP: Record<string, string> = {
  txt: "text/plain",
  md: "text/markdown",
  markdown: "text/markdown",
  pdf: "application/pdf",
  doc: "application/msword",
