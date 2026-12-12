// The wallet route queries both SPL token programs. A mistyped program id makes the RPC answer
// "String is the wrong size", so every id must decode to a 32-byte public key.
import test from "node:test";
import assert from "node:assert/strict";
import { PublicKey } from "@solana/web3.js";
import { PROGRAMS } from "../api/wallet.js";

test("token program ids are valid 32-byte public keys", () => {
  assert.equal(PROGRAMS.length, 2);
  for (const id of PROGRAMS) assert.equal(new PublicKey(id).toBytes().length, 32, id);
});

test("program ids match SPL Token and Token-2022", () => {
  assert.deepEqual(PROGRAMS, ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"]);
});
