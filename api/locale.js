// Returns the visitor's country from Vercel's edge geo header, so the site can open in the visitor's
// own language without a manual switch. No IP address is read, stored or returned: only the
// two-letter country code that Vercel already attaches to the request.
import { send } from "./_shared.js";

export function countryOf(headers) {
  const c = String(headers["x-vercel-ip-country"] || "").toUpperCase().slice(0, 2);
  return /^[A-Z]{2}$/.test(c) ? c : null;
}

export default function handler(req, res) {
  send(res, 200, { country: countryOf(req.headers) }, "private, no-store");
}
