// Runs a table set-up (CREATE TABLE IF NOT EXISTS, ALTER TABLE...) once per
// server process. Everyone who needs it while it runs waits for that one run,
// and different set-ups take turns: two running at the same moment lock the
// same tables and Postgres cancels one ("deadlock detected"), which used to
// fail part of the first page opened after every restart.
//
// Kept on globalThis because Next.js can load a module more than once per
// process. A set-up that fails is forgotten, so the next caller tries again.
// A set-up must not call another one from inside itself: it would wait forever.
type Store = { done: Map<string, Promise<void>>; last: Promise<unknown> };
const g = globalThis as typeof globalThis & { __erpSetup?: Store };

export function setupOnce(name: string, run: () => Promise<unknown>): Promise<void> {
  const store = (g.__erpSetup ??= { done: new Map(), last: Promise.resolve() });
  const known = store.done.get(name);
  if (known) return known;
  const mine = store.last.then(run).then(() => {});
  store.done.set(name, mine);
  store.last = mine.catch(() => { store.done.delete(name); });
  return mine;
}
