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
