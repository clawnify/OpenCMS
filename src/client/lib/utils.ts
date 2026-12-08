import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The edge recipes are box-shadows, so a later `shadow-none` must replace them.
const twMerge = extendTailwindMerge({
  extend: { theme: { shadow: ["edge", "raised", "float", "solid"] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Category families from DESIGN.md → Colors: generated at fixed lightness and
 * chroma per role, so every family reads equally vivid and every text-on-tint
 * pair passes contrast in both modes. Hashed from the value, so the same tag
 * (category, author) is the same colour everywhere.
 */
const CATEGORY = [
  "bg-cat-0-tint text-cat-0-text",
  "bg-cat-1-tint text-cat-1-text",
  "bg-cat-2-tint text-cat-2-text",
  "bg-cat-3-tint text-cat-3-text",
  "bg-cat-4-tint text-cat-4-text",
  "bg-cat-5-tint text-cat-5-text",
  "bg-cat-6-tint text-cat-6-text",
  "bg-cat-7-tint text-cat-7-text",
  "bg-cat-8-tint text-cat-8-text",
  "bg-cat-9-tint text-cat-9-text",
]

/** Tint fill and text classes for a data value. */
export function categoryClasses(value: string): string {
  let hash = 0
  for (let i = 0; i < value.length; i++) hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0
  return CATEGORY[Math.abs(hash) % CATEGORY.length]
}
