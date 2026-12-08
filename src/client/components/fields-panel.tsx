import { useState } from "react";
import { EyeOff, Plus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import {
  fieldLabel,
  isFieldLocked,
  type Attribute,
  type ContentType,
} from "@/lib/content-types";
import { api } from "@/lib/api";
import { FieldEditor, TYPE_ICON, TYPE_LABEL } from "./field-editor";
import { cn } from "@/lib/utils";
import { useConfirm } from "@/components/ui/confirm-dialog";

export function FieldsPanel({
  contentType,
  onChange,
}: {
  contentType: ContentType;
  onChange: () => void;
}) {
  return (
    <div className="-mx-2">
      {Object.entries(contentType.attributes).map(([key, attr]) => (
        <FieldRow
          key={key}
          contentType={contentType}
          fieldKey={key}
          attribute={attr}
          onChange={onChange}
        />
      ))}
      <p className="px-2 pt-2 pb-1 text-xs text-muted-foreground">
        Add a field with + in the table header, or in Library settings.
      </p>
    </div>
  );
}

function FieldRow({
  contentType,
  fieldKey,
  attribute,
  onChange,
}: {
  contentType: ContentType;
  fieldKey: string;
  attribute: Attribute;
  onChange: () => void;
}) {
  const [open, setOpen] = useState(false);
  const confirmAction = useConfirm();
  const Icon = TYPE_ICON[attribute.type];
  const locked = isFieldLocked(attribute);
  const label = fieldLabel(fieldKey, attribute);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "w-full flex h-8 items-center gap-2 px-2 rounded-sm text-sm hover:bg-muted text-left data-[state=open]:bg-muted",
            attribute.hidden && "opacity-50",
          )}
        >
          <Icon className="size-3.5 text-muted-foreground shrink-0" />
          <span className="flex-1 truncate">{label}</span>
          <span className="text-[0.8125rem] text-muted-foreground">
            {TYPE_LABEL[attribute.type]}
          </span>
          {attribute.hidden && <EyeOff className="size-3 text-muted-foreground" />}
        </button>
      </PopoverTrigger>
      <PopoverContent side="right" align="start" sideOffset={8} className="w-80 p-0">
        <FieldEditor
          fieldKey={fieldKey}
          attribute={attribute}
          siblingFieldKeys={Object.keys(contentType.attributes).filter((k) => k !== fieldKey)}
          onRemove={
            locked
              ? undefined
              : async () => {
                  // Same destructive edit the library dialog offers, reachable from
                  // the panel people actually browse fields in. Confirm inline rather
                  // than duplicating that dialog's whole view stack.
                  if (
                    !(await confirmAction({
                      title: `Delete the ${label} field?`,
                      description: `The ${fieldKey} column and every value stored in it are dropped from ${contentType.info.displayName}. This can't be undone.`,
                      action: "Delete field",
                    }))
                  ) {
                    return;
                  }
                  const next = { ...contentType.attributes };
                  delete next[fieldKey];
                  await api.patchContentType(contentType.uid, {
                    attributes: next,
                    applyDestructive: true,
                  });
                  onChange();
                  setOpen(false);
                }
          }
          onCommit={async (next) => {
            const isTypeChange = next.type !== attribute.type;
            const merged = { ...contentType.attributes, [fieldKey]: next };
            if (isTypeChange) {
              if (
                !(await confirmAction({
                  title: `Change ${label} from ${attribute.type} to ${next.type}?`,
                  description: `Existing values in the ${fieldKey} column may be converted or wiped.`,
                  action: "Change type",
                }))
              ) {
                return;
              }
              await api.patchContentType(contentType.uid, {
                attributes: merged,
                applyDestructive: true,
              });
            } else {
              await api.patchContentType(contentType.uid, { attributes: merged });
            }
            onChange();
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
