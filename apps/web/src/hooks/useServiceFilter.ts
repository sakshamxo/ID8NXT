import { useEffect, useState, useSyncExternalStore } from 'react';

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
