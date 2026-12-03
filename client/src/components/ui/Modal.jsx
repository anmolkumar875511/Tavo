import { useEffect, useRef } from 'react';

// A centered dialog on larger screens, a bottom sheet on phones
// size "lg" is for dialogs that hold a long list, such as a draft to review
const SIZES = { md: 'sm:max-w-md', lg: 'sm:max-w-2xl' };

export function Modal({ open, onClose, title, children, size = 'md' }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-full overflow-y-auto rounded-t-[20px] border border-line bg-surface p-0 shadow-soft backdrop:bg-ink/30 max-sm:animate-sheet-in sm:m-auto ${SIZES[size]} sm:rounded-card`}
    >
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="mt-4">{children}</div>
      </div>
    </dialog>
  );
}
