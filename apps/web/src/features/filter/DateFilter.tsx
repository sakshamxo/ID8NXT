import { CalendarDays, ChevronDown } from 'lucide-react';
import { policy, shift, type Bounds, type UsageResponse } from '@id8nxt/shared';
import { useFilterMenu } from '../../hooks/useFilterMenu.js';
import { range } from '../../lib/format.js';
import { hasTwoWeeks } from '../../lib/viewModel.js';

type Props = {
  bounds: Bounds;
  selected: Bounds;
  cards?: UsageResponse['cards'] | undefined;
  apply: (dates: Bounds) => void;
};
export function DateFilter({ bounds, selected, cards, apply }: Props) {
  const { draft, setDraft, trigger, root, close } = useFilterMenu<Bounds>();
  function submit(dates: Bounds) {
    apply(dates);
    close();
  }
  const reversed = draft && draft.from > draft.to;
  const presets = [
    ['Last 7 days', policy.weekDays],
    ['Last 14 days', policy.weekDays * 2],
  ] as const;
  return (
    <div
      className="period relative max-w-full w-full wide:w-auto"
      ref={root}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="flex w-full items-center justify-between gap-2 rounded-control hover:text-accent aria-expanded:text-accent text-sm font-medium"
        aria-expanded={!!draft}
        aria-controls={draft ? 'date-options' : undefined}
        onClick={() => setDraft(draft ? null : selected)}
      >
        <CalendarDays size={17} aria-hidden />
        <span>
          <span className="sr-only">Date range </span>
          {cards && hasTwoWeeks(selected) ? (
            <>
              {range(cards.from, cards.to)} <span className="text-sub">vs</span>{' '}
              {range(cards.priorFrom, cards.priorTo)}
            </>
          ) : (
            range(selected.from, selected.to)
          )}
        </span>
        <ChevronDown size={16} aria-hidden />
      </button>
      {draft && (
        <form
          id="date-options"
          className="filter-options panel absolute end-0 top-full mt-1.5 max-h-[75dvh] overflow-auto overscroll-contain z-30 p-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            if (!reversed) submit(draft);
          }}
        >
          <fieldset className="grid gap-2">
            <legend className="font-semibold mb-2">Date range</legend>
            {(['from', 'to'] as const).map((key) => (
              <label key={key} className="grid gap-1">
                {key === 'from' ? 'From' : 'To'}
                <input
                  className="w-full min-h-11 rounded-action border border-control px-2 text-base"
                  type="date"
                  required
                  min={bounds.from}
                  max={bounds.to}
                  value={draft[key]}
                  onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                />
              </label>
            ))}
            {reversed && (
              <p role="alert" className="notice">
                Choose an end date on or after the start date.
              </p>
            )}
            <button type="submit" className="primary mt-0" disabled={!!reversed}>
              Apply dates
            </button>
          </fieldset>
          <div className="grid text-accent font-medium mt-2">
            {presets.map(([title, n]) => {
              const from = shift(bounds.to, 1 - n);
              return (
                <button
                  key={title}
                  type="button"
                  className="rounded-action enabled:hover:bg-hover"
                  disabled={from < bounds.from}
                  onClick={() => submit({ from, to: bounds.to })}
                >
                  {title}
                </button>
              );
            })}
            <button
              type="button"
              className="rounded-action hover:bg-hover"
              onClick={() => submit(bounds)}
            >
              Full period
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
