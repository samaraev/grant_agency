import { lazy, Suspense, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { t } from '@/lib/i18n';

const AdminPhotoEditor = lazy(() => import('@/components/admin/AdminPhotoEditor'));

export default function AdminPhotoEditorDialog({ open, source, error, onOpenChange, onSave }) {
  // Filerobot portals its discard prompt to body, outside Radix's modal layer.
  const [discardConfirmationOpen, setDiscardConfirmationOpen] = useState(false);
  const handleOpenChange = (next) => {
    if (!next) setDiscardConfirmationOpen(false);
    onOpenChange(next);
  };

  return (
    <DialogPrimitive.Root
      open={open}
      modal={!discardConfirmationOpen}
      onOpenChange={handleOpenChange}
    >
      <DialogPrimitive.Portal>
        {discardConfirmationOpen ? (
          <div className="fixed inset-0 z-[60] bg-black/80" aria-hidden="true" />
        ) : (
          <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-black/80" />
        )}
        <DialogPrimitive.Content
          onEscapeKeyDown={(event) => {
            event.preventDefault();
            if (!discardConfirmationOpen) {
              document.querySelector('.admin-photo-editor .FIE_topbar-close-button')?.click();
            }
          }}
          onInteractOutside={(event) => event.preventDefault()}
          className="admin-photo-editor-dialog fixed left-1/2 top-1/2 z-[60] flex h-[90vh] max-h-[900px] w-[calc(100vw-1rem)] max-w-[1280px] -translate-x-1/2 -translate-y-1/2 flex-col gap-2 overflow-hidden border border-white/10 bg-[#263033] p-3 text-white shadow-lg sm:rounded-lg"
        >
          <DialogPrimitive.Title className="sr-only">{t.admin.common.editPhoto}</DialogPrimitive.Title>
          {error ? <p className="px-2 text-sm text-[#c9b28c]" role="alert">{error}</p> : null}
          <div className="admin-photo-editor min-h-0 flex-1">
            {source ? (
              <Suspense fallback={<p className="p-4 text-sm text-white">{t.admin.common.loading}</p>}>
                <AdminPhotoEditor
                  source={source}
                  onSave={onSave}
                  onClose={() => handleOpenChange(false)}
                  onDiscardConfirmationChange={setDiscardConfirmationOpen}
                />
              </Suspense>
            ) : null}
          </div>
          <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm p-1 opacity-70 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-white">
            <X className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">{t.admin.common.cancel}</span>
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
