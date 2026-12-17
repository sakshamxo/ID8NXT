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
        className="filter-button flex items-center justify-between gap-3"
        type="button"
        aria-label="Filter services"
        aria-describedby="selection"
        aria-expanded={!!draft}
        aria-controls={draft ? 'service-options' : undefined}
        ref={trigger}
        onClick={() => setDraft(draft ? null : selected)}
      >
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
          className="filter-options panel"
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
              <button type="button" onClick={() => setDraft(roster)}>
                Select all
              </button>
              <button type="button" onClick={() => setDraft([])}>
                Clear all
              </button>
            </div>
            {roster.map((name) => (
              <label key={name} className="flex items-center gap-3" translate="no">
                <input
                  type="checkbox"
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
            <p role="status">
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
