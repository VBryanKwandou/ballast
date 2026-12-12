// Small helpers shared by the API routes (Vercel Node functions, also mounted by the Vite dev server).
export function send(res, status, body, cache = "no-store") {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", cache);
  res.end(JSON.stringify(body));
}
export function query(req) {
  return Object.fromEntries(new URL(req.url, "http://x").searchParams);
}
export function origin(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || (String(host).startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
export const isAddress = (s) => typeof s === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
