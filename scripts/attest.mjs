// Stamps the published data on Solana devnet: one Memo transaction carrying the SHA-256 of
// public/data/snapshot.json and public/data/backtest.json. Anyone can recompute both hashes from the
// files the site serves and compare them with the memo, so the numbers cannot be edited afterwards unnoticed.
//
// usage: node scripts/attest.mjs
//   BALLAST_DEVNET_KEYPAIR  path to a devnet keypair JSON (default ~/.config/solana/id.json, the Solana CLI default)
//   SOLANA_DEVNET_RPC       devnet RPC (default https://api.devnet.solana.com)
// The secret key is read from disk only to sign. It is never printed or written anywhere.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { Connection, Keypair, PublicKey, Transaction, TransactionInstruction, LAMPORTS_PER_SOL } from "@solana/web3.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const envFile = path.join(ROOT, ".env");
const envText = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : "";
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
const DATA = path.join(ROOT, "public", "data");
const MEMO_PROGRAM = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const RPC = process.env.SOLANA_DEVNET_RPC || "https://api.devnet.solana.com";
const KEYPAIR = process.env.BALLAST_DEVNET_KEYPAIR || path.join(os.homedir(), ".config", "solana", "id.json");

const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

// snapshot.json carries its own sha256 field, computed over the document without that field
const snapshotText = fs.readFileSync(path.join(DATA, "snapshot.json"), "utf8");
const snapshot = JSON.parse(snapshotText);
const { sha256: claimed, ...body } = snapshot;
const snapshotHash = sha256(JSON.stringify(body));
if (claimed && claimed !== snapshotHash) throw new Error("snapshot.json sha256 field does not match its body");
const backtestHash = sha256(fs.readFileSync(path.join(DATA, "backtest.json"), "utf8"));

const memo = `ballast:v1 snapshot=${snapshotHash} backtest=${backtestHash} at=${snapshot.generatedAt}`;

const signer = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(KEYPAIR, "utf8"))));
const conn = new Connection(RPC, "confirmed");
const balance = await conn.getBalance(signer.publicKey);
const fee = 5_000;
if (balance < fee * 2) throw new Error(`devnet balance too low on ${signer.publicKey.toBase58()}: ${balance / LAMPORTS_PER_SOL} SOL`);

const tx = new Transaction().add(new TransactionInstruction({ programId: MEMO_PROGRAM, keys: [{ pubkey: signer.publicKey, isSigner: true, isWritable: false }], data: Buffer.from(memo, "utf8") }));
const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash("confirmed");
tx.recentBlockhash = blockhash;
tx.feePayer = signer.publicKey;
tx.sign(signer);
const signature = await conn.sendRawTransaction(tx.serialize());
await conn.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, "confirmed");
const status = await conn.getSignatureStatus(signature, { searchTransactionHistory: true });

const out = { cluster: "devnet", signature, slot: status.value?.slot ?? null, memo, snapshotSha256: snapshotHash, backtestSha256: backtestHash, snapshotAt: snapshot.generatedAt, signer: signer.publicKey.toBase58(), stampedAt: new Date().toISOString() };
fs.writeFileSync(path.join(DATA, "attest.json"), JSON.stringify(out, null, 1));
console.log(`stamped on devnet: ${signature}`);
console.log(`https://explorer.solana.com/tx/${signature}?cluster=devnet`);
console.log(`signer ${out.signer}, fee ${fee / LAMPORTS_PER_SOL} SOL, balance before ${balance / LAMPORTS_PER_SOL} SOL`);
