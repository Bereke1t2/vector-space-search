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
