import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
type PostStatus = "draft" | "live";

// Live is a signal (a success badge); draft is a fact (a quiet chip).
const STYLES: Record<PostStatus, string> = {
  live: "bg-success-tint text-success font-medium",
  draft: "bg-muted text-muted-foreground",
};

const LABELS: Record<PostStatus, string> = {
  live: "Live",
  draft: "Draft",
};

export function StatusPill({
  status,
  className,
  withChevron,
}: {
  status: PostStatus;
  className?: string;
  withChevron?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-0.5 rounded-full pl-2 pr-1.5 text-[0.8125rem] leading-5",
        !withChevron && "pr-2",
        STYLES[status],
        className,
      )}
    >
      {LABELS[status]}
      {withChevron && <ChevronDown className="size-3 opacity-60" />}
    </span>
  );
}
