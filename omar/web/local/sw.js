// src/public/sw.js
var OURS = /^\/(api|assets)\//;
var HOSTED = /^\/(api\/(icon|art|radar)\/|assets\/(looks|effects|ragdoll|stickers|sounds)\.json$)/;
addEventListener("install", () => skipWaiting());
addEventListener("activate", (event) => event.waitUntil(clients.claim()));
addEventListener("message", (event) => event.data === "claim" && event.waitUntil(clients.claim()));
addEventListener("fetch", (event) => {
  const { origin, pathname, search } = new URL(event.request.url);
  if (origin !== location.origin || !OURS.test(pathname))
    return;
  event.respondWith(HOSTED.test(pathname) ? hosted(event, pathname) : ask(event.clientId, pathname + search));
});
async function hosted(event, address) {
  const reply = await fetch(event.request);
  return reply.ok ? reply : ask(event.clientId, address);
}
var problem = (error, status) => Response.json({ error }, { status });
async function ask(id, address) {
  const page = await clients.get(id);
  if (!page)
    return problem("this page is closed", 404);
  const { port1: port, port2: theirs } = new MessageChannel;
  const next = () => new Promise((resolve) => port.onmessage = ({ data }) => resolve(data));
  const first = next();
  page.postMessage({ address }, [theirs]);
  const { status, type, body } = await first;
  const headers = { "content-type": type };
  if (body !== undefined)
    return new Response(body, { status, headers });
  const pieces = new ReadableStream({
    async pull(stream) {
      const piece = next();
      port.postMessage("more");
      const { bytes, problem: problem2 } = await piece;
      if (problem2)
        stream.error(new Error(problem2));
      else if (bytes)
        stream.enqueue(bytes);
      else
        stream.close();
    }
  }, { highWaterMark: 0 });
  return new Response(pieces, { status, headers });
}
