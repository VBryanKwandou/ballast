// Reads an owner's SPL token balances on Solana mainnet and keeps the mints Ballast tracks.
import { send, query, origin, isAddress } from "./_shared.js";

// SPL Token and Token-2022 program ids (same values as @solana/spl-token TOKEN_PROGRAM_ID and TOKEN_2022_PROGRAM_ID).
export const PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];

export default async function handler(req, res) {
  const { owner } = query(req);
  if (!isAddress(owner)) return send(res, 400, { error: "invalid owner" });
  try {
    const snap = await fetch(`${origin(req)}/data/snapshot.json`).then((r) => r.json());
    const tracked = new Map(snap.rows.filter((r) => r.mint).map((r) => [r.mint, r.sym]));
    const rpc = process.env.SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";
    const holdings = [];
    for (const programId of PROGRAMS) {
      const r = await fetch(rpc, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getTokenAccountsByOwner", params: [owner, { programId }, { encoding: "jsonParsed", commitment: "confirmed" }] }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error.message);
      for (const acc of j.result?.value ?? []) {
        const info = acc.account.data.parsed.info;
        const sym = tracked.get(info.mint);
        const amount = Number(info.tokenAmount.uiAmountString ?? info.tokenAmount.uiAmount ?? 0);
        if (sym && amount > 0) {
          const prev = holdings.find((h) => h.mint === info.mint);
          if (prev) prev.amount += amount; else holdings.push({ sym, mint: info.mint, amount });
        }
      }
    }
    send(res, 200, { owner, holdings }, "public, s-maxage=60");
  } catch (e) {
    send(res, 502, { error: String(e?.message || e) });
  }
}
