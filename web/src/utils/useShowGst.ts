import { useEffect, useState } from 'react';
import { api } from '../api/client';

/**
 * Admin "show GST" setting (GET settings/shop). When off, bills show final item prices with no
 * separate GST line; the amounts charged do not change. Hidden until loaded so a GST row never
 * flashes, and fetched once per page load.
 */
let cached: Promise<boolean> | null = null;

export function useShowGst(): boolean {
  const [show, setShow] = useState(false);
  useEffect(() => {
    cached ??= api
      .get<{ showGst: boolean }>('settings/shop')
      .then((r) => r.showGst)
      .catch(() => {
        cached = null;
        return false;
      });
    let alive = true;
    cached.then((v) => alive && setShow(v));
    return () => {
      alive = false;
    };
  }, []);
  return show;
}
