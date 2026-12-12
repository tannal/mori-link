import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
test("SQLite HTTP round trip with distinct clients", async (t) => {
  process.env.MORI_DB = ":memory:";
  const { server } = await import("../standalone/server.mjs");
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const endpoint = "http://127.0.0.1:" + server.address().port;
  const ids = [0, 1, 2].map(() =>
    crypto.randomUUID().replaceAll("-", "").repeat(2),
  );
  const call = async (i, action, data = {}, code = 200) => {
    const res = await fetch(endpoint + "/api/social", {
      method: "POST",
      headers: { "content-type": "application/json", "x-mori-token": ids[i] },
      body: JSON.stringify({ action, ...data }),
    });
    const body = await res.text();
    assert.equal(res.status, code);
    return JSON.parse(body);
  };
  const names = [
    crypto.randomUUID().slice(0, 7),
    crypto.randomUUID().slice(0, 7),
  ];
  for (let i = 0; i < 2; i++)
    await call(i, "publish", {
      card: { name: names[i], bio: "test", art: 1, tags: ["摄影"] },
    });
  const a = (await call(1, "feed")).people.find((p) => p.name === names[0]).id;
  const b = (await call(0, "feed")).people.find((p) => p.name === names[1]).id;
  await call(0, "vote", { peer: b, yes: true });
  await call(0, "send", { peer: b, text: "hi" }, 403);
  await call(1, "vote", { peer: a, yes: true });
  await call(0, "send", { peer: b, text: "hi" });
  assert.equal((await call(1, "read", { peer: a }))[0].text, "hi");
  await call(1, "send", { peer: a, text: "hello" });
  assert.equal((await call(0, "read", { peer: b }))[1].text, "hello");
  await call(2, "read", { peer: a }, 403);
  await call(1, "vote", { peer: a, yes: false });
  await call(0, "send", { peer: b, text: "hi" }, 403);
  for (let i = 0; i < 2; i++) await call(i, "pause");
});
