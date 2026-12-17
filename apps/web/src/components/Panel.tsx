import type { ReactNode } from 'react';
export function Panel({
  id,
  title,
  summary,
  children,
  compact = false,
}: {
  id: string;
  title: ReactNode;
  summary: ReactNode;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <section
      aria-labelledby={id}
      className={compact ? 'panel quality px-panel py-3 lg:py-quality text-sub' : 'panel'}
    >
      <div
        className={
          'flex flex-wrap items-center ' +
          (compact
            ? 'mb-1.5 gap-x-4 gap-y-1.5'
            : 'justify-between px-panel py-2.5 lg:py-2 min-h-section gap-2.5')
        }
      >
        <h2
          id={id}
          className={
            'text-ink flex items-center gap-2 ' +
            (compact ? 'text-[.95rem]' : 'text-[1.1rem] tracking-tight')
          }
        >
          {title}
        </h2>
        {summary}
      </div>
      {children}
    </section>
  );
}
