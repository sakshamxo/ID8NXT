import { useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';

export function ServiceSearch({ q, search }: { q: string; search: (q: string) => void }) {
  const [draft, setDraft] = useState(q);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    setDraft(q);
    return () => window.clearTimeout(timer.current);
  }, [q]);
  return (
    <label className="flex items-center gap-2 text-sub rounded-control border border-control px-3 w-full wide:w-auto wide:mr-auto wide:ml-3 focus-within:outline-2 outline-accent">
      <Search aria-hidden size={16} />
      <input
        type="search"
        aria-label="Search services by name or region"
        placeholder="Name or region"
        value={draft}
        className="min-h-11 w-full cursor-text outline-none text-base lg:text-sm text-ink placeholder:text-sub"
        onChange={(e) => {
          const next = e.currentTarget.value;
          setDraft(next);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => search(next), 150);
        }}
      />
    </label>
  );
}
