import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-sm bg-card px-3 py-2 text-sm shadow-edge transition-shadow outline-none placeholder:text-faint focus-visible:shadow-[inset_0_0_0_1px_var(--ring),0_0_0_3px_var(--ring-halo)] disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:shadow-[inset_0_0_0_1px_var(--destructive-solid)]",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
