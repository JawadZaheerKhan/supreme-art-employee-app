// Live updates: every successful save tells every open page, which then
// refreshes itself (components/LiveUpdates.tsx) - the Job Tracker's live.js,
// for this app.
//
// Saves are noticed where they all pass, at the Postgres pool (lib/db.ts), so
// no route has to announce anything. Pages are only told "something changed",
// never what.
//
// Needs one server that keeps running (the VPS). On Vercel each request may
// reach a different short-lived copy, so it stays off there: /api/live answers
// 204 and pages behave as they always did. If the app ever runs as more than
// one container, this needs Postgres LISTEN/NOTIFY instead.
//
// Imported by lib/db, which some client components pull into the browser
// bundle, so nothing here may need Node at import time.

type Page = { send: (version: string) => void; close: () => void };
type State = { on: boolean; stopping: boolean; boot: string; n: number; pages: Set<Page>; timer: ReturnType<typeof setTimeout> | null };

// On globalThis because Next.js can load a module more than once per process.
const g = globalThis as typeof globalThis & { __erpLive?: State };
const state = () => (g.__erpLive ??= { on: false, stopping: false, boot: Date.now().toString(36), n: 0, pages: new Set(), timer: null });

/** Called when the pool is created; without it live updates stay off. */
export function enableLive() {
  const s = state();
  if (s.on) return;
  s.on = true;
  // Open streams would keep a stopping server waiting; pages reconnect to the new one by themselves.
  process.on("SIGTERM", () => { s.stopping = true; for (const p of [...s.pages]) p.close(); });
}
export const liveEnabled = () => state().on;
/** Told to stop (a deploy). A page's next try can still reach this server over a connection it kept open;
 *  if that were accepted, the page would wait here for news that never comes. */
export const liveStopping = () => state().stopping;

/** "<server start>:<saves since>". The first part changes with every restart. */
export const liveVersion = () => `${state().boot}:${state().n}`;

// Saves that must not refresh anything: sign-ins, bookkeeping, and tickets
// written while *reading* Device trips - announcing those would make pages
// refresh each other for ever. (New tickets come from new punches, which are
// announced; deciding a ticket is an UPDATE, which is announced too.)
const QUIET = new Set(["sessions", "activity_log", "perm_migrations", "procurement_migrations"]);
const QUIET_INSERT = new Set(["station_device_trips"]);

/** Does this finished query count as a save people should see? */
export function isSave(text: string, rowCount: number | null | undefined): boolean {
  if (!rowCount) return false;   // nothing matched, or not a data change (CREATE, ALTER, DO)
  if (!/^\s*(?:--[^\n]*\n\s*)*(insert|update|delete|with)\b/i.test(text)) return false;
  for (const m of text.matchAll(/\b(insert\s+into|update|delete\s+from)\s+(?:only\s+)?"?([a-z_][a-z0-9_]*)"?/gi)) {
    const table = m[2].toLowerCase();
    if (table === "set") continue;   // ON CONFLICT DO UPDATE SET
    if (QUIET.has(table) || (/^insert/i.test(m[1]) && QUIET_INSERT.has(table))) continue;
    return true;
  }
  return false;
}

/** Tell every open page. A burst of saves becomes one message. */
export function announceSave() {
  const s = state();
  s.n++;
  if (s.timer) return;
  s.timer = setTimeout(() => {
    s.timer = null;
    const v = liveVersion();
    for (const p of [...s.pages]) p.send(v);
  }, 200);
}

export function addPage(page: Page): () => void {
  const pages = state().pages;
  pages.add(page);
  return () => { pages.delete(page); };
}
