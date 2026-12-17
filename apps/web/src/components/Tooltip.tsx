import { useEffect, useId, useState } from 'react';
import { Info } from 'lucide-react';

export function Tooltip({ label, description }: { label: string; description: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', dismiss);
    return () => document.removeEventListener('keydown', dismiss);
  }, [open]);
  return (
    <div
      className="absolute top-0 right-0"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setOpen(true);
      }}
      onPointerLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        className="grid size-11 place-items-center rounded-control text-sub hover:text-accent"
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
      >
        <Info size={15} aria-hidden />
      </button>
      <div
        role="tooltip"
        id={id}
        hidden={!open}
        className="absolute z-10 top-full right-0 rounded-control bg-ink p-3 text-sm text-surface w-tooltip"
      >
        {description}
      </div>
    </div>
  );
}
