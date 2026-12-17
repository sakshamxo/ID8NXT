import { useEffect, useRef, useState } from 'react';

export function useFilterMenu<T>() {
  const [draft, setDraft] = useState<T | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  function close() {
    setDraft(null);
    trigger.current?.focus();
  }
  const open = draft !== null;
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setDraft(null);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  return { draft, setDraft, trigger, root, close };
}
