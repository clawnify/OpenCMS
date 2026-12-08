import * as React from "react"

import { cn } from "@/lib/utils"

// DESIGN.md → input: white, an inset ring for the edge (no layout cost), the
// ink ring plus a soft halo on focus.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-sm bg-card px-3 py-1 text-sm shadow-edge transition-shadow outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-faint focus-visible:shadow-[inset_0_0_0_1px_var(--ring),0_0_0_3px_var(--ring-halo)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 read-only:bg-muted aria-invalid:shadow-[inset_0_0_0_1px_var(--destructive-solid)]",
        className
      )}
      {...props}
    />
  )
}

export { Input }
