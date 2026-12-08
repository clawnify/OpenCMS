import { useMemo, useRef, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { Sparkles, Loader2, Plus, Maximize } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DynamicCell } from "./dynamic-cell";
import { FieldEditor, ALL_TYPES, TYPE_ICON, TYPE_LABEL } from "./field-editor";
import { api } from "@/lib/api";
import {
  fieldLabel,
  visibleFieldEntries,
  type Attribute,
  type AttributeType,
  type ContentType,
  type Entry,
} from "@/lib/content-types";
import { cn } from "@/lib/utils";

interface EntriesTableProps {
  contentType: ContentType;
  entries: Entry[];
  onOpen: (id: number) => void;
  onPatch: (id: number, patch: Record<string, unknown>) => void;
  onContentTypeChange: () => void;
  onCreate: () => void;
  selectedId: number | null;
}

/** Default column widths per attribute type. */
const DEFAULT_WIDTH: Record<string, number> = {
  boolean: 110,
  enumeration: 130,
  image: 90,
  html: 240,
  string: 200,
  text: 240,
  uid: 200,
  integer: 110,
  decimal: 110,
  date: 130,
  datetime: 170,
  richtext: 320,
  json: 240,
};

export function EntriesTable({
  contentType,
  entries,
  onOpen,
  onPatch,
  onContentTypeChange,
  onCreate,
  selectedId,
}: EntriesTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [regeneratingCell, setRegeneratingCell] = useState<string | null>(null);
  const [regeneratingRow, setRegeneratingRow] = useState<number | null>(null);
  const [activeRow, setActiveRow] = useState<number | null>(null);
  // Which column currently has a focused cell — drives AI-icon visibility.
  // Which column has a focused cell — drives AI-icon visibility. Kept in a ref
  // (read by the header) AND state (to trigger the re-render) so it does NOT
  // enter the `columns` memo deps: recreating columns mid-interaction tears down
  // an opening Select/Popover (e.g. the date cell). State re-renders; the header
  // reads the ref via flexRender, columns stay stable.
  const [, setFocusedColumn] = useState<string | null>(null);
  const focusedColumnRef = useRef<string | null>(null);
  function focusColumn(next: string | null) {
    focusedColumnRef.current = next;
    setFocusedColumn(next);
  }

  const aiFieldKeys = useMemo(
    () =>
      visibleFieldEntries(contentType)
        .filter(([, attr]) => attr.aiConfig?.enabled)
        .map(([key]) => key),
    [contentType],
  );

  async function regenerateCell(entryId: number, fieldKey: string) {
    const cellId = `${entryId}:${fieldKey}`;
    setRegeneratingCell(cellId);
    try {
      const { value } = await api.aiGenerateField(
        contentType.info.pluralName,
        entryId,
        fieldKey,
      );
      onPatch(entryId, { [fieldKey]: value });
    } catch (e) {
      console.error("AI regenerate failed", e);
    } finally {
      setRegeneratingCell(null);
    }
  }

  // Regenerate every AI-enabled column for one row, sequentially.
  async function regenerateRow(entryId: number) {
    if (!aiFieldKeys.length) return;
    setRegeneratingRow(entryId);
    try {
      for (const fieldKey of aiFieldKeys) {
        try {
          const { value } = await api.aiGenerateField(
            contentType.info.pluralName,
            entryId,
            fieldKey,
          );
          onPatch(entryId, { [fieldKey]: value });
        } catch (e) {
          console.error("AI row regenerate failed", fieldKey, e);
        }
      }
    } finally {
      setRegeneratingRow(null);
    }
  }

  const columns = useMemo<ColumnDef<Entry>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => {
          const id = row.original.id;
          const revealed = activeRow === id || row.getIsSelected();
          const rowBusy = regeneratingRow === id;
          return (
            <CellStop>
              <div className="flex items-center gap-1">
                <Checkbox
                  checked={row.getIsSelected()}
                  onCheckedChange={(v) => row.toggleSelected(!!v)}
                  aria-label="Select row"
                />
                <Tip label="Open entry">
                  <button
                    onClick={() => onOpen(id)}
                    aria-label="Open entry"
                    className={cn(
                      "inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground [[data-agent]_&]:opacity-100",
                      revealed ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
                    )}
                  >
                    <Maximize className="size-3.5" />
                  </button>
                </Tip>
                {aiFieldKeys.length > 0 && (
                  <Tip label={rowBusy ? "Regenerating…" : "Regenerate AI fields (costs credits)"}>
                    <button
                      onClick={() => regenerateRow(id)}
                      disabled={rowBusy}
                      aria-label="Regenerate AI fields"
                      className={cn(
                        "inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground [[data-agent]_&]:opacity-100",
                        revealed || rowBusy ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
                      )}
                    >
                      {rowBusy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="size-3.5" />
                      )}
                    </button>
                  </Tip>
                )}
              </div>
            </CellStop>
          );
        },
        enableSorting: false,
        size: 96,
      },
      ...visibleFieldEntries(contentType).map(([key, attr]): ColumnDef<Entry> => ({
        id: key,
        accessorFn: (row) => row[key],
        header: () => (
          <ColumnHeader
            contentType={contentType}
            fieldKey={key}
            attr={attr}
            entries={entries}
            focused={focusedColumnRef.current === key}
            onContentTypeChange={onContentTypeChange}
            onPatch={onPatch}
          />
        ),
        size: DEFAULT_WIDTH[attr.type] ?? 180,
        cell: ({ row }) => {
          const cellId = `${row.original.id}:${key}`;
          const aiEnabled = !!attr.aiConfig?.enabled;
          const hasValue = isNonEmpty(row.original[key]);
          const busy = regeneratingCell === cellId;
          return (
            <CellStop>
              <div className="relative group/cell">
                <DynamicCell
                  value={row.original[key]}
                  attr={attr}
                  fieldKey={key}
                  onCommit={(value) => onPatch(row.original.id, { [key]: value })}
                  onOpenSheet={() => onOpen(row.original.id)}
                />
                {aiEnabled && (
                  <Tip label={busy ? "Generating…" : hasValue ? "Regenerate with AI (costs credits)" : "Generate with AI (costs credits)"}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        regenerateCell(row.original.id, key);
                      }}
                      disabled={busy}
                      aria-label={hasValue ? "Regenerate with AI" : "Generate with AI"}
                      className={cn(
                        "absolute top-1/2 right-0 size-6 -translate-y-1/2 rounded-sm bg-card shadow-raised inline-flex items-center justify-center text-muted-foreground hover:text-foreground [[data-agent]_&]:opacity-100",
                        busy ? "opacity-100" : "opacity-0 group-hover/cell:opacity-100 focus-visible:opacity-100",
                      )}
                    >
                      {busy ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Sparkles className="size-3" />
                      )}
                    </button>
                  </Tip>
                )}
              </div>
            </CellStop>
          );
        },
      })),
      {
        id: "__add_column__",
        header: () => (
          <AddColumnHeader
            contentType={contentType}
            onContentTypeChange={onContentTypeChange}
          />
        ),
        cell: () => null,
        enableSorting: false,
        size: 44,
      },
    ],
    [
      contentType,
      entries,
      onOpen,
      onPatch,
      onContentTypeChange,
      regeneratingCell,
      regeneratingRow,
      activeRow,
      aiFieldKeys,
    ],
  );

  const table = useReactTable({
    data: entries,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableRowSelection: true,
    getRowId: (row) => String(row.id),
    defaultColumn: { minSize: 60, size: 160, maxSize: 480 },
  });

  // Vertical rules only pay off on a wide grid (DESIGN.md → Table pages):
  // six or more columns, where they keep a row scannable.
  const columnRules = visibleFieldEntries(contentType).length >= 6;

  return (
    <div
      className="flex-1 overflow-auto [&>[data-slot=table-container]]:overflow-x-visible"
      onFocus={(e) => focusColumn((e.target as HTMLElement).getAttribute("data-field"))}
      onBlur={() => focusColumn(null)}
    >
      <Table
        className={cn(
          "table-fixed border-collapse [&_tbody_tr:last-child]:border-b",
          columnRules && "[&_tr>:nth-last-child(n+3)]:border-r [&_tr>*]:border-rule",
        )}
      >
        <TableHeader>
          {table.getHeaderGroups().map((hg) => (
            <TableRow key={hg.id} className="hover:bg-transparent">
              {hg.headers.map((h) => (
                <TableHead
                  key={h.id}
                  style={{
                    width: `${h.getSize()}px`,
                    maxWidth: `${h.column.columnDef.maxSize ?? h.getSize()}px`,
                  }}
                  className="overflow-hidden text-ellipsis"
                >
                  {h.isPlaceholder
                    ? null
                    : flexRender(h.column.columnDef.header, h.getContext())}
                </TableHead>
              ))}
              {/* Fill the remaining row width while keeping field and control widths fixed. */}
              <TableHead aria-hidden="true" className="p-0" />
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                onClick={() => setActiveRow(row.original.id)}
                onDoubleClick={() => onOpen(row.original.id)}
                className={cn(
                  "group",
                  selectedId === row.original.id && "bg-muted",
                )}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    style={{
                      width: `${cell.column.getSize()}px`,
                      maxWidth: `${cell.column.columnDef.maxSize ?? cell.column.getSize()}px`,
                    }}
                    className="overflow-hidden"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
                <TableCell aria-hidden="true" className="p-0" />
              </TableRow>
            ))}
        </TableBody>
      </Table>
      {entries.length === 0 && (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <div className="space-y-1">
            <h2 className="text-[0.9375rem] font-semibold">
              No {contentType.info.displayName.toLowerCase()} yet
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              Add the first {contentType.info.singularName}, then edit it right in the table.
              Add a column with + in the header.
            </p>
          </div>
          <Button variant="outline" onClick={onCreate}>
            <Plus />
            New {contentType.info.singularName}
          </Button>
        </div>
      )}
    </div>
  );
}

/** Loading is the shape of the answer: a header and a few rows. */
export function EntriesSkeleton() {
  return (
    <div className="flex-1 overflow-hidden" aria-busy="true" aria-label="Loading entries">
      <div className="flex h-8 items-center gap-6 border-b border-rule px-3">
        {[64, 120, 96, 72].map((w, i) => (
          <span key={i} className="h-2.5 animate-pulse rounded-full bg-muted" style={{ width: w }} />
        ))}
      </div>
      {Array.from({ length: 8 }, (_, r) => (
        <div key={r} className="flex h-8 items-center gap-6 border-b border-rule px-3">
          {[64, 180, 120, 56].map((w, i) => (
            <span key={i} className="h-2.5 animate-pulse rounded-full bg-muted" style={{ width: w - ((r * 13 + i * 7) % 30) }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function ColumnHeader({
  contentType,
  fieldKey,
  attr,
  entries,
  focused,
  onContentTypeChange,
  onPatch,
}: {
  contentType: ContentType;
  fieldKey: string;
  attr: Attribute;
  entries: Entry[];
  focused: boolean;
  onContentTypeChange: () => void;
  onPatch: (id: number, patch: Record<string, unknown>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const aiEnabled = !!attr.aiConfig?.enabled;
  const label = fieldLabel(fieldKey, attr);
  // Always visible when AI is on (or the popover/focus is active); otherwise
  // only on column-name hover.
  const showAi = aiEnabled || focused || open;

  async function regenerateAll() {
    setBulkBusy(true);
    try {
      for (const e of entries) {
        try {
          const { value } = await api.aiGenerateField(
            contentType.info.pluralName,
            Number(e.id),
            fieldKey,
          );
          onPatch(Number(e.id), { [fieldKey]: value });
        } catch (err) {
          console.error("Bulk AI failed for row", e.id, err);
        }
      }
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div className="group/col flex items-center gap-1.5">
      <span className="truncate">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <Tip label={aiEnabled ? "AI is on for this column" : "Configure this column and its AI"}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Configure ${label}`}
              className={cn(
                "ml-auto inline-flex items-center justify-center size-6 rounded-sm transition-opacity hover:bg-muted [[data-agent]_&]:opacity-100",
                aiEnabled ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                showAi ? "opacity-100" : "opacity-0 group-hover/col:opacity-100 focus-visible:opacity-100",
              )}
            >
              <Sparkles className="size-3.5" />
            </button>
          </PopoverTrigger>
        </Tip>
        <PopoverContent
          side="bottom"
          align="end"
          sideOffset={6}
          className="w-80 p-0 flex flex-col max-h-[var(--radix-popover-content-available-height)]"
        >
          <FieldEditor
            fieldKey={fieldKey}
            attribute={attr}
            siblingFieldKeys={Object.keys(contentType.attributes).filter((k) => k !== fieldKey)}
            onCommit={async (next) => {
              await api.patchContentType(contentType.uid, {
                attributes: { ...contentType.attributes, [fieldKey]: next },
              });
              onContentTypeChange();
              setOpen(false);
            }}
          />
          {aiEnabled && entries.length > 0 && (
            <div className="border-t border-border px-3 py-2">
              <Button
                variant="outline"
                onClick={regenerateAll}
                disabled={bulkBusy}
                className="w-full"
              >
                {bulkBusy ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Sparkles className="size-3.5" />
                )}
                Regenerate for all {entries.length} {entries.length === 1 ? "row" : "rows"}
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** Trailing "+" column header — adds a new field/column to the library. */
function AddColumnHeader({
  contentType,
  onContentTypeChange,
}: {
  contentType: ContentType;
  onContentTypeChange: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState("");
  const [type, setType] = useState<AttributeType>("string");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    const k = key.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
    if (!k) return setError("Field key is required.");
    if (k in contentType.attributes) return setError(`Field "${k}" already exists.`);
    setBusy(true);
    setError(null);
    try {
      const attr: Attribute =
        type === "enumeration"
          ? ({ type: "enumeration", enum: ["option_a", "option_b"] } as Attribute)
          : ({ type } as Attribute);
      await api.patchContentType(contentType.uid, {
        attributes: { ...contentType.attributes, [k]: attr },
      });
      onContentTypeChange();
      setKey("");
      setType("string");
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tip label="Add field">
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Add field"
            className="mx-auto flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Plus className="size-3.5" />
          </button>
        </PopoverTrigger>
      </Tip>
      <PopoverContent side="bottom" align="end" sideOffset={6} className="w-72 p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
          className="space-y-3"
        >
          <div className="space-y-1.5">
            <Label>Field key</Label>
            <Input
              autoFocus
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="my_field"
              className="font-mono text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select value={type} onValueChange={(t: AttributeType) => setType(t)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ALL_TYPES.map((t) => {
                  const Icon = TYPE_ICON[t];
                  return (
                    <SelectItem key={t} value={t}>
                      <span className="inline-flex items-center gap-2">
                        <Icon className="size-3.5 opacity-60" />
                        {TYPE_LABEL[t]}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Adding…" : "Add field"}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function isNonEmpty(v: unknown): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === "string") return v.trim() !== "";
  return true;
}

function CellStop({ children }: { children: React.ReactNode }) {
  return <div onClick={(e) => e.stopPropagation()}>{children}</div>;
}
