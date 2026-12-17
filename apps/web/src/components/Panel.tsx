import type { ReactNode } from 'react';
export function Panel({
  id,
  title,
  summary,
  children,
}: {
  id: string;
  title: ReactNode;
  summary: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={'panel ' + id}>
      <div
        className={
          id +
          '-heading flex items-center flex-wrap ' +
          (id === 'services' ? 'justify-between' : '')
        }
      >
        <h2 className="flex items-center gap-2" id={id}>
          {title}
        </h2>
        {summary}
      </div>
      {children}
    </section>
  );
}
