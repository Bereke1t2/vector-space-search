"use client"

import { Download } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatScore } from "@/lib/format"
import type { RankingModel, SearchResult } from "@/lib/types"

interface SearchStatsProps {
  query: string
  model: RankingModel
  results: SearchResult[]
  elapsedMs: number | null
  onExport: () => void
}

export function SearchStats({ query, model, results, elapsedMs, onExport }: SearchStatsProps) {
  const topScore = results[0]?.similarity ?? 0
  const avgScore = results.length
    ? results.reduce((sum, result) => sum + result.similarity, 0) / results.length
    : 0
  const queryTerms = results[0]?.queryTerms ?? []

  return (
    <div className="mb-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-200">
            Search Results ({results.length})
          </h3>
          <Badge variant="outline" className="uppercase text-xs">
            {model === "bm25" ? "BM25" : "TF-IDF Cosine"}
          </Badge>
          {elapsedMs !== null && (
            <span className="text-xs text-slate-500 dark:text-slate-400">{elapsedMs.toFixed(1)} ms</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
            Query: &ldquo;{query}&rdquo;
          </Badge>
          <Button variant="outline" size="sm" onClick={onExport}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export JSON
          </Button>
        </div>
      </div>

      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-blue-700 dark:text-blue-300 mb-2">Query terms:</p>
          <div className="flex flex-wrap gap-2">
            {queryTerms.map((term) => (
              <Badge key={term} variant="outline" className="bg-white dark:bg-slate-800">
                {term}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex gap-6 text-sm">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Top score</p>
            <p className="font-semibold text-slate-800 dark:text-slate-200">{formatScore(topScore)}</p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Average</p>
            <p className="font-semibold text-slate-800 dark:text-slate-200">{formatScore(avgScore)}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
