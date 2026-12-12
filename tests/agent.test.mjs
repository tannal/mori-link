import test from "node:test";
import assert from "node:assert/strict";
import { deep, opener, demo } from "../lib/agent.ts";
test("direct provider request, context cap, failure and draft", async (t) => {
  const real = globalThis.fetch;
  t.after(() => (globalThis.fetch = real));
  const calls = [];
  globalThis.fetch = async (url, opt) => {
    calls.push([url, opt]);
    return calls.length === 1
      ? Response.json({ choices: [{ message: { content: "hello" } }] })
      : new Response(null, { status: 401 });
  };
  const chat = (msgs = []) => deep("fixture", "deepseek-flash", "system", msgs);
  assert.equal(
    await chat(
      Array.from({ length: 30 }, (_, i) => ({
        mine: i % 2 === 0,
        text: String(i),
      })),
    ),
    "hello",
  );
  const [url, opt] = calls[0];
  assert.equal(url, "https://api.deepseek.com/chat/completions");
  assert.equal(opt.headers.Authorization, "Bearer fixture");
  assert.equal(JSON.parse(opt.body).messages.length, 25);
  assert.ok(!opt.body.includes("fixture"));
  await assert.rejects(chat(), /无效/);
  assert.ok(opener(demo.card, demo.people[0]).includes("山野来信"));
});
