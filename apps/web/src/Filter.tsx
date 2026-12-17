import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, ListFilter } from 'lucide-react';
import { z } from 'zod';
import { serviceListSchema, roster, type Service } from '@id8nxt/shared';

const filterSchema = z.strictObject({ service: serviceListSchema.optional() });
function subscribe(notify: () => void) {
  window.addEventListener('popstate', notify);
  return () => window.removeEventListener('popstate', notify);
}
function navigate(services: Service[], replace = false) {
  const url = new URL(location.href);
  url.search = services.length === roster.length ? '' : '?service=' + services.join(',');
  if (replace) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
  window.dispatchEvent(new Event('popstate'));
}
export function useServiceFilter() {
  const query = useSyncExternalStore(subscribe, () => location.search);
  const params = new URLSearchParams(query);
  const parsed = filterSchema.safeParse(Object.fromEntries(params));
  const invalid = !parsed.success || params.getAll('service').length > 1;
  const [notice, setNotice] = useState(false);
  useEffect(() => {
    if (invalid) {
      navigate(roster, true);
      setNotice(true);
    }
  }, [invalid]);
  const selected =
    invalid || !parsed.data?.service
      ? roster
      : roster.filter((name) => parsed.data.service?.includes(name));
  return {
    selected,
    notice,
    apply: (next: Service[]) => {
      setNotice(false);
      navigate(next);
    },
  };
}

export function Filter({ selected, apply }: ReturnType<typeof useServiceFilter>) {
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
              : selected.length + ' services'}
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
