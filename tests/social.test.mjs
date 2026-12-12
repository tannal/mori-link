import test from "node:test";
import assert from "node:assert/strict";
import { database } from "../standalone/store.mjs";
import { handle } from "../lib/social.ts";
import { credential } from "../lib/shared.ts";
const db = database(":memory:");
const token = (user, origin = "https://localhost") =>
  credential("fixture-" + user, origin);
async function call(user, action, data = {}, expected = 200) {
  const request = new Request("https://localhost/api/social", {
    method: "POST",
    headers: { "x-mori-token": await token(user) },
    body: JSON.stringify({ action, ...data }),
  });
  const result = await handle(request, db);
  const payload = await result.json();
  assert.equal(result.status, expected, JSON.stringify(payload));
  return payload;
}
test("identity is stable and origin-scoped", async () => {
  assert.equal(await token("A"), await token("A"));
  assert.notEqual(await token("A"), await token("A", "https://other.example"));
  assert.equal(
    (await handle(new Request("https://localhost"), db)).status,
    401,
  );
});
test("approved cards only, affinity, mutual consent, isolation, pause and block", async () => {
  const publish = (name, tag) =>
    call(name, "publish", {
      card: { name, bio: "hello", art: 0, tags: [tag], secret: "private" },
    });
  await publish("A", "电影");
  await publish("B", "电影");
  await publish("C", "编程");
  const feed = await call("A", "feed");
  assert.equal(feed.people[0].name, "B");
  assert.ok(!JSON.stringify(feed).includes("private"));
  assert.equal((await call("D", "feed")).people.length, 0);
  const peer = feed.people[0].id;
  await call("A", "vote", { peer, yes: true });
  await call("A", "send", { peer, text: "no" }, 403);
  const a = (await call("B", "feed")).people.find(
    (p) => p.state === "incoming",
  ).id;
  await call("B", "vote", { peer: a, yes: true });
  await call("B", "send", { peer: a, text: "hi" });
  assert.equal((await call("A", "read", { peer }))[0].text, "hi");
  await call("C", "read", { peer }, 403);
  await call("C", "send", { peer, text: "no" }, 403);
  assert.equal((await call("B", "pause")).people.length, 1);
  assert.equal((await call("C", "feed")).people.length, 1);
  await call("A", "vote", { peer, yes: false });
  await call("B", "read", { peer: a }, 403);
  await call("A", "send", { peer, text: "no" }, 403);
});
test("students see other study partners by default, not unrelated social cards", async () => {
  const card = {
    name: "student",
    art: 1,
    bio: "一起练习",
    tags: ["求职搭子", "模拟面试", "半导体"],
  };
  const one = await call("student", "publish", { card });
  assert.equal(one.people.length, 0);
  const two = await call("partner", "publish", {
    card: { ...card, name: "partner" },
  });
  assert.deepEqual(
    two.people.map((p) => p.name),
    ["student"],
  );
  const other = await call("C", "feed");
  assert.ok(!other.people.some((p) => p.name === "partner"));
});
