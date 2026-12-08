import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

// DESIGN.md → Components: every button is 28px at an 8px corner. Ink is the
// one solid action per screen; secondary is white with the raised shadow ring;
// ghost is for Cancel and toolbar view-state. A leading icon sits 2px tighter.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-1.5 rounded-sm text-sm font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-2 aria-invalid:ring-destructive-solid [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-solid hover:bg-primary-hover",
        outline: "bg-card text-foreground shadow-raised hover:bg-muted aria-expanded:bg-muted",
        secondary: "bg-card text-foreground shadow-raised hover:bg-muted aria-expanded:bg-muted",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive: "bg-destructive-tint text-destructive hover:bg-destructive-solid hover:text-destructive-foreground",
        link: "text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground",
      },
      size: {
        default: "h-7 px-2 has-[>svg:first-child]:pl-1.5",
        xs: "h-7 px-2 has-[>svg:first-child]:pl-1.5",
        sm: "h-7 px-2 has-[>svg:first-child]:pl-1.5",
        lg: "h-8 px-3",
        icon: "size-7",
        "icon-xs": "size-6",
        "icon-sm": "size-7",
        "icon-lg": "size-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
