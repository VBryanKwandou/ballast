// Where each burnShare constant in lib/universe.mjs comes from. The share is written by hand from the
// protocol's DefiLlama methodology note, not read from an API field, so the UI shows the source and date.
export const BURN_SRC: Record<string, { url: string; checked: string }> = {
  ORE: { url: "https://defillama.com/protocol/ore-protocol", checked: "2026-12-12" },
  RENDER: { url: "https://defillama.com/protocol/render-network-bme", checked: "2026-12-12" },
  GEOD: { url: "https://defillama.com/protocol/geodnet", checked: "2026-12-12" },
};
