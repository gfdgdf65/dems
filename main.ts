const TARGET_DOMAIN = (Deno.env.get("TARGET_DOMAIN") ?? "https://your-target-domain.com").replace(/\/$/, "");
const INDEX_URL = Deno.env.get("INDEX_URL") ?? "";
const PORT = Number(Deno.env.get("PORT") ?? "8000");

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "forwarded",
  "x-forwarded-host",
  "x-forwarded-proto",
  "x-forwarded-port",
]);

function isWebSocketRequest(request: Request): boolean {
  return (request.headers.get("upgrade") ?? "").toLowerCase() === "websocket";
}

async function getIndexHtml(): Promise<Response> {
  try {
    if (INDEX_URL) {
      const upstream = await fetch(INDEX_URL);
      return new Response(await upstream.text(), {
        status: upstream.status,
        headers: { "content-type": "text/html; charset=UTF-8" },
      });
    }

    const html = await Deno.readTextFile(new URL("./public/index.html", import.meta.url));
    return new Response(html, {
      headers: { "content-type": "text/html; charset=UTF-8" },
    });
  } catch {
    return new Response("Index file not found", { status: 404 });
  }
}

function buildForwardHeaders(request: Request): Headers {
  const headers = new Headers();
  let realClientIp: string | null = null;

  for (const [name, value] of request.headers) {
    const key = name.toLowerCase();

    if (HOP_BY_HOP_HEADERS.has(key)) continue;
    if (key.startsWith("x-nf-") || key.startsWith("x-netlify-")) continue;

    if (key === "x-real-ip" || key === "x-forwarded-for") {
      realClientIp ??= value;
      continue;
    }

    headers.set(key, value);
  }

  if (realClientIp) headers.set("x-forwarded-for", realClientIp);
  return headers;
}

function buildResponseHeaders(upstreamHeaders: Headers): Headers {
  const headers = new Headers();

  for (const [name, value] of upstreamHeaders) {
    const key = name.toLowerCase();
    if (key === "transfer-encoding") continue;
    headers.set(name, value);
  }

  return headers;
}

async function handler(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);

    if (url.pathname === "/" && !isWebSocketRequest(request)) {
      return await getIndexHtml();
    }

    if (!TARGET_DOMAIN || TARGET_DOMAIN === "https://your-target-domain.com") {
      return new Response("TARGET_DOMAIN is not configured", { status: 500 });
    }

    const targetUrl = `${TARGET_DOMAIN}${url.pathname}${url.search}`;
    const method = request.method.toUpperCase();
    const hasBody = method !== "GET" && method !== "HEAD";

    const upstreamResponse = await fetch(targetUrl, {
      method,
      headers: buildForwardHeaders(request),
      body: hasBody ? request.body : undefined,
      redirect: "manual",
    });

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: buildResponseHeaders(upstreamResponse.headers),
    });
  } catch (error) {
    console.error(error);
    return new Response("Bad Gateway: Relay Failed", { status: 502 });
  }
}

Deno.serve({ port: PORT }, handler);
