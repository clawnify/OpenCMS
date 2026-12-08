import { useState } from "react";
import { Code2, Columns3, MoreHorizontal, Plus, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tip } from "@/components/ui/tooltip";
import { FieldsPanel } from "./fields-panel";
import { LibraryDialog } from "./library-dialog";
import { NewLibraryDialog } from "./new-library-dialog";
import { ApiDialog } from "./api-dialog";
import type { ContentType } from "@/lib/content-types";

/**
 * The open library's actions, in the page toolbar: its fields, its public API,
 * its settings, and a new library. Navigation between libraries is <AppNav>'s
 * job; these are what used to sit beside it.
 */
export function LibraryActions({
  contentType,
  entryCount,
  onContentTypesChange,
  onCreated,
}: {
  contentType: ContentType;
  entryCount?: number;
  onContentTypesChange: () => void;
  onCreated: (ct: ContentType) => void;
}) {
  const [fieldsOpen, setFieldsOpen] = useState(false);
  const [apiOpen, setApiOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);

  return (
    <>
      <Button variant="ghost" className="hidden sm:inline-flex" onClick={() => setFieldsOpen(true)}>
        <Columns3 />
        Fields
      </Button>
      <Button variant="ghost" className="hidden sm:inline-flex" onClick={() => setApiOpen(true)}>
        <Code2 />
        API
      </Button>
      <DropdownMenu>
        <Tip label="Library options">
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Library options">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
        </Tip>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem className="sm:hidden" onSelect={() => setFieldsOpen(true)}>
            <Columns3 /> Fields
          </DropdownMenuItem>
          <DropdownMenuItem className="sm:hidden" onSelect={() => setApiOpen(true)}>
            <Code2 /> API
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setSettingsOpen(true)}>
            <Settings2 /> Library settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setNewOpen(true)}>
            <Plus /> New library
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={fieldsOpen} onOpenChange={setFieldsOpen}>
        <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
          <DialogBody className="space-y-3">
            <DialogTitle>{contentType.info.displayName} fields</DialogTitle>
            <FieldsPanel contentType={contentType} onChange={onContentTypesChange} />
          </DialogBody>
        </DialogContent>
      </Dialog>

      <ApiDialog
        open={apiOpen}
        onOpenChange={setApiOpen}
        pluralName={contentType.info.pluralName}
        displayName={contentType.info.displayName}
      />

      <LibraryDialog
        contentType={settingsOpen ? contentType : null}
        entryCount={entryCount}
        onClose={() => setSettingsOpen(false)}
        onChange={onContentTypesChange}
      />

      <NewLibraryDialog
        open={newOpen}
        onOpenChange={setNewOpen}
        onCreated={(ct) => {
          setNewOpen(false);
          onCreated(ct);
        }}
      />
    </>
  );
}

/** The first-run action when there is no library yet. */
export function NewLibraryButton({ onCreated }: { onCreated: (ct: ContentType) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        New library
      </Button>
      <NewLibraryDialog
        open={open}
        onOpenChange={setOpen}
        onCreated={(ct) => {
          setOpen(false);
          onCreated(ct);
        }}
      />
    </>
  );
}
