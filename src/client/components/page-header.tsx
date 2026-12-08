import type { ReactNode } from "react";

/** The page toolbar: 40px, the sidebar brand row's height, so their rules run
 *  as one line. Title in 14px / 600 with its count beside it, actions right
 *  (DESIGN.md → "The toolbar has a grammar"). */
export function PageHeader({ title, meta, children }: { title: string; meta?: string; children?: ReactNode }) {
  return (
    <header className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
      <div className="flex min-w-0 items-baseline gap-2">
        <h1 className="truncate text-sm font-semibold">{title}</h1>
        {meta && <span className="shrink-0 text-[0.8125rem] text-muted-foreground tabular-nums">{meta}</span>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-1.5">{children}</div>}
    </header>
  );
}
