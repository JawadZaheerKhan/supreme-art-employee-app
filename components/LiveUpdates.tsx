"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMe } from "@/components/MeProvider";
import { runLiveReloads } from "@/lib/useLiveReload";

// Keeps the page on screen up to date: listens to /api/live and refreshes when
// something is saved anywhere (see lib/live.ts). Filters, scroll position and
// half-filled forms stay, because the page is updated in place, not reloaded.
//
// It waits while the page is hidden or someone is typing, then catches up.

const GAP_MS = 2000;              // at most one refresh every 2 s, however busy the factory is
const TYPING_MS = 60_000;         // a field typed in this recently is still being filled in
const RETRY_MS = 1000;
const RECONNECT_MS = 5000;

const FIELD = "input, textarea, select, [contenteditable=true]";
const isSearch = (el: Element) =>
  el instanceof HTMLInputElement && (el.type === "search" || /^(🔍|search|name, employee id)/i.test(el.placeholder.trim()));

export default function LiveUpdates() {
  const router = useRouter();
  const { authenticated } = useMe();

  useEffect(() => {
    if (!authenticated || typeof EventSource === "undefined") return;
    let source: EventSource | null = null;
    let seen = "";                 // the last version this page is up to date with
    let boot = "";                 // the server start this page was loaded from
    let pending = "";
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let typedAt = 0;
    const typed = new Set<Element>();

    const onInput = (e: Event) => {
      const el = e.target;
      if (el instanceof Element && el.matches(FIELD) && !isSearch(el)) { typed.add(el); typedAt = Date.now(); }
    };
    const typing = () => {
      const el = document.activeElement;
      if (!el || !el.matches(FIELD) || isSearch(el)) return false;
      // Inside data-live-hold the reload would replace the field itself, so wait until it is left.
      return typed.has(el) && (Date.now() - typedAt < TYPING_MS || !!el.closest("[data-live-hold]"));
    };
    // Something typed and still on the page: a form that may not be saved yet.
    const unsaved = () => [...typed].some(el => el.isConnected && (el as HTMLInputElement).value !== "");

    const catchUp = () => {
      timer = null;
      if (!pending || document.visibilityState !== "visible") return;
      const wait = typing() ? RETRY_MS : last + GAP_MS - Date.now();
      if (wait > 0) { timer = setTimeout(catchUp, wait); return; }
      seen = pending; pending = ""; last = Date.now();
      runLiveReloads();
      // After a deploy Next.js can only refresh an old page by reloading it completely, which would lose a
      // half-filled form. Leave such a page alone; it updates when the person moves on.
      if (seen.split(":")[0] !== boot && unsaved()) return;
      router.refresh();
    };
    const heard = (v: string) => {
      if (!seen) { seen = v; boot = v.split(":")[0]; return; }
      if (v === seen) return;
      pending = v;
      if (!timer) timer = setTimeout(catchUp, 0);
    };
    let opened = false;
    let retry: ReturnType<typeof setTimeout> | null = null;
    const connect = () => {
      if (retry) { clearTimeout(retry); retry = null; }
      source?.close();
      source = new EventSource("/api/live");
      source.onopen = () => { opened = true; };
      source.onmessage = e => heard(e.data);
      // The browser reconnects by itself after a dropped line, but gives up on an error answer, such as the
      // proxy's 503 in the middle of a deploy. Never opened at all = live updates are off here (Vercel).
      source.onerror = () => {
        if (opened && source?.readyState === EventSource.CLOSED && !retry) retry = setTimeout(connect, RECONNECT_MS);
      };
    };
    // Phones drop the connection in the background. Coming back, ask again: the first message says whether
    // anything was missed.
    let hiddenAt = 0;
    const onShow = () => {
      if (document.visibilityState !== "visible") { hiddenAt = Date.now(); return; }
      if (source?.readyState !== EventSource.OPEN || (hiddenAt && Date.now() - hiddenAt > 10_000)) connect();
      hiddenAt = 0;
      if (pending && !timer) catchUp();
    };

    connect();
    document.addEventListener("input", onInput, true);
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", onShow);
    return () => {
      source?.close();
      if (timer) clearTimeout(timer);
      if (retry) clearTimeout(retry);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pageshow", onShow);
    };
  }, [authenticated, router]);

  return null;
}
