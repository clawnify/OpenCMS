import { useEffect, useRef, useState } from "react";
import { ImageIcon, Code as CodeIcon, Calendar as CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { StatusPill } from "./status-pill";
import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api";
import type { Attribute, EnumerationAttribute } from "@/lib/content-types";
import { cn, categoryClasses } from "@/lib/utils";
import { Tip } from "@/components/ui/tooltip";

// Free-text fields that name a category-like value render as colored data pills.
const CATEGORICAL_KEYS = new Set(["category", "author", "tag", "type", "owner"]);

interface CellProps {
  value: unknown;
  attr: Attribute;
  fieldKey: string;
  onCommit: (value: unknown) => void;
  onOpenSheet: () => void;
}

/**
 * Render the inline editor for a given attribute type. The richtext + json
 * cells defer to the slide-in sheet rather than editing in place.
 */
export function DynamicCell(props: CellProps) {
  const { attr, fieldKey } = props;
  if (
    (attr.type === "string" || attr.type === "text") &&
    CATEGORICAL_KEYS.has(fieldKey)
  ) {
    return <PillCell {...props} />;
  }
  switch (attr.type) {
    case "boolean":
      return <BooleanCell {...props} />;
    case "enumeration":
      return <EnumerationCell {...props} attr={attr as EnumerationAttribute} />;
    case "image":
      return <ImageCell {...props} />;
    case "html":
      return <HtmlCell {...props} />;
    case "richtext":
      return <RichTextPreviewCell {...props} />;
    case "date":
      return <DateCell {...props} />;
    case "datetime":
      return <DateTimeCell {...props} />;
    case "integer":
    case "decimal":
      return <NumberCell {...props} />;
    case "json":
      return <JsonPreviewCell {...props} />;
    case "uid":
      return <TextCell {...props} className="font-mono text-xs text-muted-foreground" />;
    case "text":
      return <LongTextPreviewCell {...props} />;
    case "string":
    default:
      return <TextCell {...props} />;
  }
}

// ── Implementations ─────────────────────────────────────────────────

function TextCell({
  value,
  onCommit,
  className,
  fieldKey,
}: CellProps & { className?: string }) {
  const [local, setLocal] = useState(String(value ?? ""));
  useEffect(() => setLocal(String(value ?? "")), [value]);
  return (
    <input
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => {
        if (local !== String(value ?? "")) onCommit(local);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") {
          setLocal(String(value ?? ""));
          (e.target as HTMLInputElement).blur();
        }
      }}
      data-field={fieldKey}
      className={cn(
        "w-full bg-transparent text-[0.8125rem] focus:outline-none border-0 ring-0 px-0 py-0",
        className,
      )}
    />
  );
}

/** Categorical free-text (category, author, tag) shown as a stable colored
 *  data pill; click to edit inline. */
function PillCell({ value, onCommit, fieldKey }: CellProps) {
  const [editing, setEditing] = useState(false);
  const [local, setLocal] = useState(String(value ?? ""));
  useEffect(() => setLocal(String(value ?? "")), [value]);
  const str = String(value ?? "").trim();

  if (editing) {
    return (
      <input
        autoFocus
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={() => {
          setEditing(false);
          if (local !== String(value ?? "")) onCommit(local);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") {
            setLocal(String(value ?? ""));
            setEditing(false);
          }
        }}
        data-field={fieldKey}
        className="w-full bg-transparent text-[0.8125rem] focus:outline-none border-0 ring-0 px-0 py-0"
      />
    );
  }

  if (!str) {
    return (
      <button
        onClick={() => setEditing(true)}
        data-field={fieldKey}
        aria-label="Set a value"
        className="text-[0.8125rem] text-muted-foreground hover:text-foreground"
      >
        —
      </button>
    );
  }

  return (
    <Tip label={str}>
      <button
        onClick={() => setEditing(true)}
        data-field={fieldKey}
        className={cn(
          "inline-flex h-5 max-w-full items-center truncate rounded-full px-2 text-[0.8125rem] leading-5 font-medium",
          categoryClasses(str.toLowerCase()),
        )}
      >
        <span className="truncate">{str}</span>
      </button>
    </Tip>
  );
}

function NumberCell({ value, onCommit, fieldKey }: CellProps) {
  const [local, setLocal] = useState(String(value ?? ""));
  useEffect(() => setLocal(String(value ?? "")), [value]);
  return (
    <input
      type="number"
      value={local}
      onChange={(e) => setLocal(e.target.value)}
      onBlur={() => {
        const n = local === "" ? null : Number(local);
        if (n !== value) onCommit(n);
      }}
      data-field={fieldKey}
      className="w-full bg-transparent text-[0.8125rem] tabular-nums focus:outline-none border-0 ring-0 px-0 py-0"
    />
  );
}

function BooleanCell({ value, onCommit }: CellProps) {
  const yes = !!value;
  return (
    <Checkbox
      checked={yes}
      onCheckedChange={(v) => onCommit(v === true)}
      aria-label="Toggle"
    />
  );
}

function EnumerationCell({
  value,
  onCommit,
  attr,
  fieldKey,
}: CellProps & { attr: EnumerationAttribute }) {
  const isStatus = fieldKey === "status" && attr.enum.every((v) => v === "draft" || v === "live");
  const v = String(value ?? attr.enum[0] ?? "");
  return (
    <Select value={v} onValueChange={(next) => onCommit(next)}>
      {isStatus ? (
        <SelectTrigger className="w-auto gap-0 rounded-full bg-transparent p-0 shadow-none data-[size=default]:h-5 [&>svg]:hidden">
          <StatusPill status={(v as "draft" | "live") ?? "draft"} withChevron />
        </SelectTrigger>
      ) : (
        <SelectTrigger className="-ml-1 w-auto bg-transparent px-1 shadow-none data-[size=default]:h-6 text-[0.8125rem] text-muted-foreground hover:text-foreground gap-1 [&>svg]:opacity-50">
          <span>{v}</span>
        </SelectTrigger>
      )}
      <SelectContent align="start">
        {attr.enum.map((opt) =>
          isStatus ? (
            <SelectItem key={opt} value={opt}>
              <StatusPill status={opt as "draft" | "live"} />
            </SelectItem>
          ) : (
            <SelectItem key={opt} value={opt}>
              {opt}
            </SelectItem>
          ),
        )}
      </SelectContent>
    </Select>
  );
}

function ImageCell({ value, onCommit }: CellProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const url = typeof value === "string" ? value : null;

  async function pick(file: File) {
    setBusy(true);
    try {
      const res = await api.uploadImage(file);
      onCommit(res.url);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) pick(f);
          e.target.value = "";
        }}
      />
      {url ? (
        <Tip label="Replace image">
        <button
          onClick={() => fileRef.current?.click()}
          aria-label="Replace image"
          className="block h-6 w-9 overflow-hidden rounded-sm shadow-edge hover:shadow-[inset_0_0_0_1px_var(--ring)]"
        >
          <img
            src={url}
            alt=""
            className={cn("h-full w-full object-cover", busy && "opacity-50")}
          />
        </button>
        </Tip>
      ) : (
        <Tip label="Upload image">
          <button
            onClick={() => fileRef.current?.click()}
            aria-label="Upload image"
            className="flex h-6 w-9 items-center justify-center rounded-sm bg-muted text-muted-foreground hover:text-foreground"
          >
            <ImageIcon className="size-3.5" />
          </button>
        </Tip>
      )}
    </>
  );
}

function HtmlCell({ value, onOpenSheet }: CellProps) {
  const html = typeof value === "string" ? value.trim() : "";
  return (
    <Tip label="Open HTML editor">
      <button
        onClick={onOpenSheet}
        className="block w-full text-left text-xs font-mono text-muted-foreground truncate hover:text-foreground"
      >
        {html ? (
          <span className="inline-flex items-center gap-1">
            <CodeIcon className="size-3 opacity-60" />
            {html.replace(/\s+/g, " ").slice(0, 80)}
          </span>
        ) : (
          <span className="font-sans text-[0.8125rem] text-muted-foreground">Click to edit HTML</span>
        )}
      </button>
    </Tip>
  );
}

/** Parse a "YYYY-MM-DD" string into a local Date (no timezone shift). */
function parseDateOnly(s: unknown): Date | undefined {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(s)) return undefined;
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toDateOnly(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function DateCell({ value, onCommit, fieldKey }: CellProps) {
  const date = parseDateOnly(value);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          data-field={fieldKey}
          className="flex items-center gap-1.5 text-[0.8125rem] tabular-nums text-muted-foreground hover:text-foreground focus:outline-none"
        >
          <CalendarIcon className="size-3.5 opacity-60" />
          {date ? format(date, "MMM d, yyyy") : <span className="text-muted-foreground">Pick a date</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(d) => onCommit(d ? toDateOnly(d) : null)}
        />
      </PopoverContent>
    </Popover>
  );
}

function DateTimeCell({ value, onCommit, fieldKey }: CellProps) {
  const str = typeof value === "string" ? value : "";
  const datePart = str.slice(0, 10);
  const timePart = str.replace(" ", "T").slice(11, 16) || "00:00";
  const date = parseDateOnly(datePart);

  function commit(nextDate: Date | undefined, nextTime: string) {
    const dPart = nextDate ? toDateOnly(nextDate) : datePart;
    if (!dPart) return onCommit(null);
    onCommit(`${dPart}T${nextTime || "00:00"}`);
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          data-field={fieldKey}
          className="flex items-center gap-1.5 text-[0.8125rem] tabular-nums text-muted-foreground hover:text-foreground focus:outline-none"
        >
          <CalendarIcon className="size-3.5 opacity-60" />
          {date ? `${format(date, "MMM d, yyyy")} ${timePart}` : <span className="text-muted-foreground">Pick a date</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date}
          onSelect={(d) => commit(d, timePart)}
        />
        <div className="border-t border-border p-2">
          <input
            type="time"
            value={timePart}
            onChange={(e) => commit(date, e.target.value)}
            className="h-8 w-full rounded-sm bg-card px-2 text-sm tabular-nums shadow-edge outline-none focus:shadow-[inset_0_0_0_1px_var(--ring),0_0_0_3px_var(--ring-halo)]"
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Long text is edited in the side panel, whose box keeps line breaks. A
 *  one-line input here would drop them from the text it saves. */
function LongTextPreviewCell({ value, onOpenSheet, fieldKey }: CellProps) {
  const text = String(value ?? "");
  return (
    <Tip label={text ? text.slice(0, 280) : "Open the editor"}>
      <button
        onClick={onOpenSheet}
        data-field={fieldKey}
        className="block w-full truncate text-left text-[0.8125rem] text-muted-foreground hover:text-foreground"
      >
        {text || "\u2014"}
      </button>
    </Tip>
  );
}

function RichTextPreviewCell({ value, onOpenSheet }: CellProps) {
  return (
    <Tip label="Open rich-text editor">
      <button
        onClick={onOpenSheet}
        className="block w-full truncate text-left text-[0.8125rem] text-muted-foreground hover:text-foreground"
      >
        {previewRichText(value) || "Click to edit content"}
      </button>
    </Tip>
  );
}

function JsonPreviewCell({ value, onOpenSheet }: CellProps) {
  const display =
    typeof value === "string"
      ? value
      : value === null || value === undefined
        ? ""
        : JSON.stringify(value);
  return (
    <Tip label="Open JSON editor">
      <button
        onClick={onOpenSheet}
        className="block w-full text-left text-xs font-mono text-muted-foreground truncate hover:text-foreground"
      >
        {display || <span className="font-sans text-[0.8125rem] text-muted-foreground">Click to edit JSON</span>}
      </button>
    </Tip>
  );
}

function previewRichText(value: unknown): string {
  if (typeof value !== "string") return "";
  try {
    const doc = JSON.parse(value);
    let out = "";
    function walk(node: { text?: string; content?: unknown[] }) {
      if (typeof node?.text === "string") out += node.text + " ";
      const children = node?.content as Array<{ text?: string; content?: unknown[] }> | undefined;
      children?.forEach(walk);
    }
    walk(doc);
    return out.trim();
  } catch {
    return "";
  }
}
