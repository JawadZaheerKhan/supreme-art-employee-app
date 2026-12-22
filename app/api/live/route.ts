import { getSession } from "@/lib/auth";
import { addPage, liveEnabled, liveStopping, liveVersion } from "@/lib/live";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const PING_MS = 25_000;             // keeps an idle connection open through the proxy
const MAX_MS = 60 * 60_000;         // then the page reconnects, and its sign-in is checked again

// GET /api/live - Server-Sent Events, one stream per open page. Each message
// is only a version (see lib/live.ts): a new one means something was saved.
export async function GET(req: Request) {
  const off = () => new Response(null, { status: 204 });   // 204: the browser stops asking
  if (process.env.VERCEL) return off();
  // The page tries again in a few seconds and reaches the new server.
  if (liveStopping()) return new Response(null, { status: 503, headers: { Connection: "close" } });
  const user = await getSession();
  if (!user) return new Response(null, { status: 401 });
  if (!liveEnabled()) return off();

  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (s: string) => { try { controller.enqueue(enc.encode(s)); } catch { stop(); } };
      const remove = addPage({ send: v => write(`data: ${v}\n\n`), close: () => stop() });
      const ping = setInterval(() => write(": ping\n\n"), PING_MS);
      const end = setTimeout(() => stop(), MAX_MS);
      stop = () => {
        stop = () => {};
        remove(); clearInterval(ping); clearTimeout(end);
        try { controller.close(); } catch { /* already closed */ }
      };
      req.signal.addEventListener("abort", () => stop());
      write(`retry: 5000\ndata: ${liveVersion()}\n\n`);
    },
    cancel() { stop(); },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",   // no-transform: nothing on the way may hold it back to compress it
      "X-Accel-Buffering": "no",
    },
  });
}
