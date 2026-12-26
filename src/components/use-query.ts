"use client";
import { useEffect, useState } from "react";
/** Selection state that can be deep-linked with ?key=value. Unknown values are ignored. */
export function useQueryState(key: string, initial: string, allowed: (v: string) => boolean): [string, (v: string) => void] {
  const [v, set] = useState(initial);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const q = new URLSearchParams(window.location.search).get(key); if (q && allowed(q)) set(q); }, []);
  return [v, set];
}
