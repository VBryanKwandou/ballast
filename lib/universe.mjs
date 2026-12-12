// Solana protocol tokens Ballast tracks. `llama` = DefiLlama fees slug (holders revenue),
// `cg` = CoinGecko coin id, `mint` = SPL mint on Solana mainnet (checked onchain at build time).
// `burn` = share of holder revenue spent on tokens that are burned, so it already shows up as lower supply
// (DefiLlama methodology, checked 2026-12-12). Buybacks that are held or paid to stakers count as 0.
export const UNIVERSE = [
  { sym: "PUMP", name: "Pump.fun", llama: "pump", cg: "pump-fun" },
  { sym: "JUP", name: "Jupiter", llama: "jupiter", cg: "jupiter-exchange-solana" },
  { sym: "ORE", name: "ORE", llama: "ore-protocol", cg: "ore", burn: 0.9 }, // 90% of bought ORE is buried, 10% to stakers
  { sym: "RAY", name: "Raydium", llama: "raydium", cg: "raydium" },
  { sym: "PYTH", name: "Pyth Network", llama: "pyth", cg: "pyth-network" },
  { sym: "RENDER", name: "Render", llama: "render-network-bme", cg: "render-token", burn: 1 }, // burn-mint equilibrium: job fees burn RENDER
  { sym: "MET", name: "Meteora", llama: "meteora", cg: "meteora" },
  { sym: "ORCA", name: "Orca", llama: "orca", cg: "orca" },
  { sym: "JTO", name: "Jito", llama: "jito", cg: "jito-governance-token" },
  { sym: "GEOD", name: "Geodnet", llama: "geodnet", cg: "geodnet", burn: 1 }, // bought back and sent to the burn address
  { sym: "DBR", name: "deBridge", llama: "debridge", cg: "debridge" },
  { sym: "MPLX", name: "Metaplex", llama: "metaplex", cg: "metaplex" },
  { sym: "KMNO", name: "Kamino", llama: "kamino", cg: "kamino" },
  { sym: "DRIFT", name: "Drift", llama: "drift", cg: "drift-protocol" },
  { sym: "CLOUD", name: "Sanctum", llama: "sanctum", cg: "sanctum-2" },
  { sym: "PRCL", name: "Parcl", llama: "parcl", cg: "parcl" },
];
