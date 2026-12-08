import { AppNav, reportLocation, type AppNavItem } from "@clawnify/app/client";
import { useEffect, useState, useCallback, useMemo } from "react";
import { Database, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { LibraryActions, NewLibraryButton } from "./components/library-actions";
import { PageHeader } from "./components/page-header";
import { EntriesTable, EntriesSkeleton } from "./components/entries-table";
import { SlugDuplicatesBanner } from "./components/slug-duplicates-banner";
import { EntryEditor } from "./components/entry-editor";
import { useRouter } from "./hooks/use-router";
import { useContentTypes } from "./hooks/use-content-types";
import { api } from "./lib/api";
import type { ContentType, Entry } from "./lib/content-types";

// The app's name opens its home: the first library.
const HOME: AppNavItem = { id: "home", label: "CMS", href: "/", home: true };

export function App() {
  const { path, navigate } = useRouter();
  useEffect(() => { reportLocation(window.location.pathname + window.location.search); }, [path]);
  const { list: contentTypes, loading: typesLoading, refresh: refreshContentTypes } =
    useContentTypes();
  const confirmAction = useConfirm();

  const route = parseRoute(path, contentTypes);

  const activeCT: ContentType | null = useMemo(() => {
    if (!route) return contentTypes[0] ?? null;
    return contentTypes.find((c) => c.info.pluralName === route.pluralName) ?? null;
  }, [contentTypes, route]);

  const [entries, setEntries] = useState<Entry[]>([]);
  // Which library `entries` belongs to: until it matches the open one, the
  // table shows its skeleton rather than the last library's rows.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [active, setActive] = useState<Entry | null>(null);

  const loadEntries = useCallback(async () => {
    if (!activeCT) {
      setEntries([]);
      return;
    }
    const plural = activeCT.info.pluralName;
    const list = await api.listEntries(plural);
    setEntries(list);
    setLoadedFor(plural);
  }, [activeCT]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const selectedId = route?.entryId ?? null;

  useEffect(() => {
    if (selectedId == null || !activeCT) {
      setActive(null);
      return;
    }
    const cached = entries.find((e) => e.id === selectedId);
    if (cached) {
      setActive(cached);
      return;
    }
    api
      .getEntry(activeCT.info.pluralName, selectedId)
      .then(setActive)
      .catch(() => navigate(`/${activeCT.info.pluralName}`));
  }, [selectedId, entries, activeCT, navigate]);

  async function createEntry() {
    if (!activeCT) return;
    const created = await api.createEntry(activeCT.info.pluralName);
    setEntries((p) => [created, ...p]);
    navigate(`/${activeCT.info.pluralName}/${created.id}`);
  }

  function onEntryChange(updated: Entry) {
    setEntries((list) => list.map((e) => (e.id === updated.id ? updated : e)));
    setActive(updated);
  }

  async function patchEntry(id: number, patch: Record<string, unknown>) {
    if (!activeCT) return;
    setEntries((list) => list.map((e) => (e.id === id ? ({ ...e, ...patch } as Entry) : e)));
    try {
      const saved = await api.updateEntry(activeCT.info.pluralName, id, patch);
      onEntryChange(saved);
    } catch (err) {
      console.error(err);
      loadEntries();
    }
  }

  async function onDelete() {
    if (!active || !activeCT) return;
    const label = String(active.title ?? active.name ?? `Entry #${active.id}`);
    const ok = await confirmAction({
      title: `Delete "${label}"?`,
      description: `This ${activeCT.info.singularName} and its notes are removed from ${activeCT.info.displayName} and from the public API. This can't be undone.`,
      action: `Delete ${activeCT.info.singularName}`,
    });
    if (!ok) return;
    await api.deleteEntry(activeCT.info.pluralName, Number(active.id));
    setEntries((list) => list.filter((e) => e.id !== active.id));
    navigate(`/${activeCT.info.pluralName}`);
  }

  const activeId = activeCT?.info.pluralName ?? "";
  const entriesReady = !!activeCT && loadedFor === activeCT.info.pluralName;

  // One <AppNav>: standalone it is this app's sidebar, inside Clawnify the
  // dashboard lists the same libraries in its own sidebar.
  const nav = [
    {
      items: [
        HOME,
        ...contentTypes.map((ct) => ({
          id: ct.info.pluralName,
          label: ct.info.displayName,
          href: `/${ct.info.pluralName}`,
          icon: "database",
          count: ct.info.pluralName === activeId && entriesReady ? entries.length : undefined,
        })),
      ],
    },
  ];

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground md:flex-row">
      <AppNav title="CMS" icon="database" active={activeId} groups={nav}
        onNavigate={(item) => navigate(item.href ?? "/")} />
      {/* min-h-0: in a column (the phone strip, the dashboard) main would
          otherwise grow to the table's full height and never scroll. */}
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {typesLoading && !contentTypes.length ? (
          <>
            <header className="flex h-10 shrink-0 items-center border-b border-border px-4">
              <span className="h-3.5 w-28 animate-pulse rounded-full bg-muted" />
            </header>
            <EntriesSkeleton />
          </>
        ) : activeCT ? (
          <>
            <PageHeader
              title={activeCT.info.displayName}
              meta={entriesReady ? `${entries.length} ${entries.length === 1 ? "entry" : "entries"}` : undefined}
            >
              <LibraryActions
                contentType={activeCT}
                entryCount={entriesReady ? entries.length : undefined}
                onContentTypesChange={refreshContentTypes}
                onCreated={(ct) => {
                  refreshContentTypes();
                  navigate(`/${ct.info.pluralName}`);
                }}
              />
              <Button onClick={createEntry}>
                <Plus />
                New {activeCT.info.singularName}
              </Button>
            </PageHeader>
            {entriesReady ? (
              <>
                <SlugDuplicatesBanner
                  contentType={activeCT}
                  entries={entries}
                  onOpen={(id) => navigate(`/${activeCT.info.pluralName}/${id}`)}
                />
                <EntriesTable
                  contentType={activeCT}
                  entries={entries}
                  onOpen={(id) => navigate(`/${activeCT.info.pluralName}/${id}`)}
                  onPatch={patchEntry}
                  onContentTypeChange={refreshContentTypes}
                  onCreate={createEntry}
                  selectedId={selectedId}
                />
              </>
            ) : (
              <EntriesSkeleton />
            )}
          </>
        ) : (
          <>
            <PageHeader title="CMS" />
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <span className="flex size-10 items-center justify-center rounded-md bg-accent-tint text-accent-text">
                <Database className="size-5" />
              </span>
              <div className="space-y-1">
                <h2 className="text-[0.9375rem] font-semibold">No libraries yet</h2>
                <p className="max-w-sm text-sm text-muted-foreground">
                  A library is one kind of content, such as articles or products: a table of
                  entries with its own fields and a public JSON API.
                </p>
              </div>
              <NewLibraryButton
                onCreated={(ct) => {
                  refreshContentTypes();
                  navigate(`/${ct.info.pluralName}`);
                }}
              />
            </div>
          </>
        )}
      </main>

      <Sheet
        open={!!active}
        onOpenChange={(open) => {
          if (!open && activeCT) navigate(`/${activeCT.info.pluralName}`);
        }}
      >
        <SheetContent
          side="right"
          showCloseButton={false}
          overlayClassName="bg-black/10"
          className="p-0 gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[80vw] data-[side=right]:lg:max-w-[1200px]"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          {active && activeCT && (
            <>
              <SheetTitle className="sr-only">
                Edit {activeCT.info.singularName}: {String(active.title ?? active.name ?? active.id)}
              </SheetTitle>
              <SheetDescription className="sr-only">
                Edit fields and rich-text content for the selected entry.
              </SheetDescription>
              <EntryEditor
                key={active.id}
                contentType={activeCT}
                entry={active}
                onChange={onEntryChange}
                onClose={() => navigate(`/${activeCT.info.pluralName}`)}
                onDelete={onDelete}
              />
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

interface RouteMatch {
  pluralName: string;
  entryId: number | null;
}

function parseRoute(path: string, contentTypes: ContentType[]): RouteMatch | null {
  const trimmed = path.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!trimmed) return null;
  const parts = trimmed.split("/");
  const pluralName = parts[0];
  // Only treat as a route if the plural name matches a known library, so we
  // don't trip on unrelated paths during dev.
  if (!contentTypes.find((c) => c.info.pluralName === pluralName)) return { pluralName, entryId: null };
  const entryId = parts[1] ? Number(parts[1]) : null;
  return { pluralName, entryId: Number.isFinite(entryId) ? entryId : null };
}
