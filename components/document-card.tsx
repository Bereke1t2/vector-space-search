"use client"

import type React from "react"
import { motion } from "framer-motion"
import { X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { countWords, formatFileTypeLabel } from "@/lib/format"

interface DocumentCardProps {
  id: string
  name: string
  content: string
  type: string
  icon: React.ReactNode
  onRemove: (id: string) => void
}

export function DocumentCard({ id, name, content, type, icon, onRemove }: DocumentCardProps) {
  const words = countWords(content)

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
      className="flex items-center justify-between p-4 border rounded-lg bg-white dark:bg-slate-800 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-center min-w-0">
        <div className="shrink-0">{icon}</div>
        <div className="ml-3 min-w-0">
          <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{name}</p>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <Badge variant="outline" className="text-xs">
              {formatFileTypeLabel(type)}
            </Badge>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {words.toLocaleString()} words · {content.length.toLocaleString()} chars
            </p>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
            {content.substring(0, 120)}
          </p>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Remove ${name}`}
        onClick={() => onRemove(id)}
        className="shrink-0 text-slate-400 hover:text-red-500 dark:text-slate-500 dark:hover:text-red-400"
      >
        <X className="h-5 w-5" />
      </Button>
    </motion.div>
  )
}
