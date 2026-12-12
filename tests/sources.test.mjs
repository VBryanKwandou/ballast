import test from "node:test";
import assert from "node:assert/strict";
import { getJSON } from "../lib/sources.mjs";

// A fetch stub that answers with the given statuses in order and counts the calls.
function stub(statuses) {
  const real = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    const status = statuses[Math.min(calls++, statuses.length - 1)];
    return { ok: status >= 200 && status < 300, status, json: async () => ({ status }) };
  };
  return { calls: () => calls, restore: () => (globalThis.fetch = real) };
}

test("a 404 fails at once, without retrying", async () => {
  const s = stub([404]);
  try {
    await assert.rejects(getJSON("https://example.test/x", {}, 4, 1), /404/);
    assert.equal(s.calls(), 1);
  } finally {
    s.restore();
  }
});

test("rate limits and server errors are retried until an answer arrives", async () => {
  const s = stub([429, 503, 200]);
  try {
    assert.deepEqual(await getJSON("https://example.test/x", {}, 4, 1), { status: 200 });
    assert.equal(s.calls(), 3);
  } finally {
    s.restore();
  }
});

test("the key never appears in an error message", async () => {
  const s = stub([400]);
  try {
    await assert.rejects(getJSON("https://example.test/x?x_cg_pro_api_key=SECRET&a=1", {}, 4, 1), (e) => !String(e.message).includes("SECRET"));
  } finally {
    s.restore();
  }
});
