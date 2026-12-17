import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ListFilter } from 'lucide-react';
import { roster, type Service } from '@id8nxt/shared';
import { number } from '../../lib/format.js';
export function Filter({
  selected,
  apply,
}: {
  selected: Service[];
  apply: (selected: Service[]) => void;
}) {
  const [draft, setDraft] = useState<Service[] | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  function close() {
    setDraft(null);
    trigger.current?.focus();
  }
  useEffect(() => {
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setDraft(null);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, []);
  return (
    <div
      className="filter relative"
      ref={root}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      <button
        className="filter-button flex items-center justify-between gap-3 rounded-control font-medium bg-surface px-3.5 py-2 border border-control hover:bg-hover hover:text-accent hover:border-accent aria-expanded:bg-hover aria-expanded:text-accent aria-expanded:border-accent"
        type="button"
        aria-labelledby="filter-label selection"

        aria-expanded={!!draft}
        aria-controls={draft ? 'service-options' : undefined}
        ref={trigger}
        onClick={() => setDraft(draft ? null : selected)}
      >
        <span id="filter-label" className="sr-only">
          Filter services
        </span>
        <ListFilter size={18} aria-hidden />
        <span id="selection">
          {selected.length === roster.length
            ? 'All services'
            : selected.length === 1
              ? selected[0]
              : number(selected.length) + ' services'}
        </span>
        <ChevronDown size={16} aria-hidden />
      </button>
      {draft && (
        <form
          id="service-options"
          className="filter-options panel absolute end-0 top-full mt-1.5 max-h-[75dvh] overflow-auto overscroll-contain z-30 p-4 text-[.9rem]"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.length) {
              apply(draft);
              close();
            }
          }}
        >
          <fieldset>
            <legend className="font-semibold">Filter services</legend>
            <div className="flex flex-wrap items-center justify-between">
              <button
                type="button"
                className="text-accent font-medium hover:underline"
                onClick={() => setDraft(roster)}
              >
                Select all
              </button>
              <button
                type="button"
                className="text-accent font-medium hover:underline"
                onClick={() => setDraft([])}
              >
                Clear all
              </button>
            </div>
            {roster.map((name) => (
              <label
                key={name}
                className="flex items-center gap-3 rounded-action px-1.5 hover:bg-selected focus-within:bg-selected"
                translate="no"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-accent shrink-0"
                  name="service"
                  value={name}
                  checked={draft.includes(name)}
                  onChange={(e) =>
                    setDraft(e.target.checked ? [...draft, name] : draft.filter((s) => s !== name))
                  }
                />
                {name}
              </label>
            ))}
          </fieldset>
          {!draft.length && (
            <p className="notice" role="status">
              No services selected. Choose at least one service to apply the filter.
            </p>
          )}
          <button type="submit" disabled={!draft.length} className="primary w-full">
            Apply filter
          </button>
        </form>
      )}
    </div>
  );
}
