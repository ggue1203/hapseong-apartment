import { useEffect, useState } from 'react';

const Q = '(min-width: 900px) and (orientation: landscape)';

export type Layout = 'phone' | 'tablet';

function get(): Layout {
  return typeof matchMedia !== 'undefined' && matchMedia(Q).matches ? 'tablet' : 'phone';
}

export function useLayout(): Layout {
  const [v, set] = useState<Layout>(get);
  useEffect(() => {
    const m = matchMedia(Q);
    const f = () => set(get());
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return v;
}
