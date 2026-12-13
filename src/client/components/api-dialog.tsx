import { useState } from "react";
import { Check, Copy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Tip } from "@/components/ui/tooltip";

/**
 * Documents the public read-only JSON API for a library. The list/read routes
 * under /api/entries/** are exposed publicly (see clawnify.json public_routes),
 * so anyone can consume the content as a headless CMS without auth.
 */
export function ApiDialog({
  open,
  onOpenChange,
  pluralName,
  displayName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pluralName: string;
  displayName: string;
}) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const listUrl = `${origin}/api/entries/${pluralName}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 gap-0">
        <DialogHeader className="px-5 pt-5 pb-3">
          <DialogTitle>Public API · {displayName}</DialogTitle>
          <DialogDescription>
            Read-only JSON, no auth required. Use it as a headless CMS — fetch your
            content from any site, app, or agent.
          </DialogDescription>
        </DialogHeader>

        <div className="px-5 pb-4 space-y-4">
          <Zone label="Collection URL">
            <CodeBlock text={listUrl} />
            <p className="text-xs text-muted-foreground">
              Paste this straight into Framer/AnySync, Zapier, or any sync tool — just the
              URL, method <code className="font-mono">GET</code>, no auth.
            </p>
          </Zone>

          <Zone label="Endpoints">
            <EndpointRow method="GET" path={`/api/entries/${pluralName}`} desc="List entries" />
            <EndpointRow method="GET" path={`/api/entries/${pluralName}/:id`} desc="Get one entry" />
            <EndpointRow method="GET" path="/api/openapi.json" desc="OpenAPI schema" />
          </Zone>

          <Zone label="Example">
            <CodeBlock text={`curl ${listUrl}`} />
          </Zone>

          <Zone label="Narrowing the list">
            <CodeBlock text={`${listUrl}?fields=title,slug&limit=25&page=1`} />
            <p className="text-xs text-muted-foreground">
              A listed entry carries all of its content, so an index page that only needs a
              few columns should say so with{" "}
              <code className="font-mono">fields</code>. Add{" "}
              <code className="font-mono">limit</code> and{" "}
              <code className="font-mono">page</code> to page; the response's{" "}
              <code className="font-mono">X-Total-Count</code> header carries the total. All
              three are optional — plain{" "}
              <code className="font-mono">GET</code> still returns everything.
            </p>
          </Zone>

          <Zone label="In JavaScript">
            <CodeBlock
              text={`const res = await fetch("${listUrl}");\nconst ${pluralName} = await res.json();`}
            />
          </Zone>

          <p className="text-xs text-muted-foreground">
            Only <code className="font-mono">GET</code> under{" "}
            <code className="font-mono">/api/entries</code> is public. Creating, updating,
            and deleting entries require an authenticated session.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Zone({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="text-[0.8125rem] font-medium text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function EndpointRow({ method, path, desc }: { method: string; path: string; desc: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="inline-flex h-5 w-11 shrink-0 items-center justify-center rounded-xs bg-success-tint text-xs font-medium text-success">
        {method}
      </span>
      <code className="font-mono text-xs text-foreground">{path}</code>
      <span className="ml-auto text-xs text-muted-foreground">{desc}</span>
    </div>
  );
}

/**
 * Copy that survives the dashboard iframe: the async Clipboard API is blocked
 * there without a `clipboard-write` permission, so fall back to a temporary
 * textarea + execCommand("copy") (allowed during the click gesture).
 */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function CodeBlock({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="group relative rounded-sm bg-muted">
      <pre className="overflow-x-auto px-3 py-2.5 text-xs font-mono whitespace-pre-wrap break-all">
        {text}
      </pre>
      <Tip label={copied ? "Copied" : "Copy"}>
        <button
          onClick={async () => {
            const ok = await copyText(text);
            if (ok) {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }
          }}
          aria-label="Copy"
          className={cn(
            "absolute right-1.5 top-1.5 inline-flex size-6 items-center justify-center rounded-sm bg-card text-muted-foreground shadow-raised hover:text-foreground",
            "opacity-0 group-hover:opacity-100 focus:opacity-100 [[data-agent]_&]:opacity-100",
          )}
        >
          {copied ? <Check className="size-3.5 text-success" strokeWidth={2.5} /> : <Copy className="size-3.5" />}
        </button>
      </Tip>
    </div>
  );
}
