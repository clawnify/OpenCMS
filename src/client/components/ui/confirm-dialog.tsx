import * as React from "react"
import { AlertDialog as AlertDialogPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"

// DESIGN.md → Interaction: a destructive action confirms in an AlertDialog that
// names the object and says what is lost. Never window.confirm.
// `useConfirm()` gives call sites the same one-line shape window.confirm had:
//   if (!(await confirmAction({ title: `Delete "${name}"?`, ... }))) return;
interface ConfirmOptions {
  title: string
  description?: React.ReactNode
  action?: string
  destructive?: boolean
}

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void }

const ConfirmContext = React.createContext<(o: ConfirmOptions) => Promise<boolean>>(
  async () => false,
)

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = React.useState<Pending | null>(null)
  const confirm = React.useCallback(
    (o: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ ...o, resolve })),
    [],
  )
  function settle(ok: boolean) {
    pending?.resolve(ok)
    setPending(null)
  }
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialogPrimitive.Root open={!!pending} onOpenChange={(o) => !o && settle(false)}>
        <AlertDialogPrimitive.Portal>
          <AlertDialogPrimitive.Overlay className="fixed inset-0 z-50 overflow-y-auto bg-black/30 data-open:animate-in data-open:fade-in-0">
            <div className="flex min-h-full items-center justify-center p-4">
              <AlertDialogPrimitive.Content className="relative grid w-full max-w-sm gap-4 rounded-lg bg-popover p-5 text-sm text-popover-foreground shadow-float outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95">
                <div className="flex min-w-0 flex-col gap-2">
                  <AlertDialogPrimitive.Title className="text-[0.9375rem] leading-snug font-semibold">
                    {pending?.title}
                  </AlertDialogPrimitive.Title>
                  {pending?.description && (
                    <AlertDialogPrimitive.Description className="text-sm text-muted-foreground">
                      {pending.description}
                    </AlertDialogPrimitive.Description>
                  )}
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <AlertDialogPrimitive.Cancel asChild>
                    <Button variant="ghost">Cancel</Button>
                  </AlertDialogPrimitive.Cancel>
                  <AlertDialogPrimitive.Action asChild>
                    <Button variant={pending?.destructive === false ? "default" : "destructive"} onClick={() => settle(true)}>
                      {pending?.action ?? "Delete"}
                    </Button>
                  </AlertDialogPrimitive.Action>
                </div>
              </AlertDialogPrimitive.Content>
            </div>
          </AlertDialogPrimitive.Overlay>
        </AlertDialogPrimitive.Portal>
      </AlertDialogPrimitive.Root>
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  return React.useContext(ConfirmContext)
}
