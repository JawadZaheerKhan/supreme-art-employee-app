"use client";
import { useEffect, useRef } from "react";

// For pages that load their own data (fetch in an effect): run `reload` when
// anything is saved anywhere. Pages whose data comes from the server as props
// don't need it - components/LiveUpdates.tsx refreshes those.
//
// `reload` should be quiet (no "Loading..." flash) and must not overwrite
// anything the person is still filling in.
const reloads = new Set<() => void>();
export const runLiveReloads = () => { for (const r of [...reloads]) r(); };

export function useLiveReload(reload: () => void) {
  const latest = useRef(reload);
  useEffect(() => { latest.current = reload; });
  useEffect(() => {
    const run = () => latest.current();
    reloads.add(run);
    return () => { reloads.delete(run); };
  }, []);
}
