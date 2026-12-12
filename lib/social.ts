import { affinity, type Card, type Person } from "./shared.ts";

interface Store {
  prepare(sql: string): {
    bind(...args: (number | string)[]): {
      first(): Promise<unknown>;
      run(): Promise<{ meta: { changes: number } }>;
      all(): Promise<{ results: unknown[] }>;
    };
  };
}
type Profile = { id: string; card: string; active: number };
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const err = (error: string, status = 400) => reply({ error }, status);
const valid = (v: unknown, max: number): v is string =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max;
function clean(c: Card): Card | null {
  if (
    !c ||
    !valid(c.name, 24) ||
    !valid(c.bio, 240) ||
    !Array.isArray(c.tags) ||
    !c.tags.length ||
    c.tags.length > 6 ||
    !c.tags.every((t) => valid(t, 16)) ||
    !Number.isInteger(c.art) ||
    c.art < 0 ||
    c.art > 7
  )
    return null;
  return {
    name: c.name.trim(),
    bio: c.bio.trim(),
    tags: [...new Set(c.tags.map((t) => t.trim()))],
    art: c.art,
  };
}
const mutual =
  "EXISTS(SELECT 1 FROM choices a JOIN choices b ON b.src=a.dst AND b.dst=a.src WHERE a.src=? AND a.dst=? AND a.vote=1 AND b.vote=1)";
export async function handle(req: Request, db: Store) {
  try {
    const token = req.headers.get("x-mori-token");
    if (!token || !/^[0-9a-f]{64}$/.test(token))
      return err("身份无效，请重新连接。", 401);
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(token),
    );
    const key = Array.from(new Uint8Array(hash), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
    const text = await req.text();
    if (text.length > 10000) return err("请求太长。");
    const body = JSON.parse(text),
      { action, peer } = body;
    const q = (s: string, ...args: (string | number)[]) =>
      db.prepare(s).bind(...args);
    if (action === "publish") {
      const card = clean(body.card);
      if (!card) return err("请填写昵称、简介和 1 到 6 个兴趣。");
      await q(
        "INSERT INTO profiles VALUES(?,?,?,1,?) ON CONFLICT(credential) DO UPDATE SET card=excluded.card,active=1,updated=excluded.updated",
        crypto.randomUUID(),
        key,
        JSON.stringify(card),
        Date.now(),
      ).run();
    }
    const me = (await q(
      "SELECT id,card,active FROM profiles WHERE credential=?",
      key,
    ).first()) as Profile | null;
    if (!me)
      return action === "feed"
        ? reply({ active: false, people: [] })
        : err("请先填写匹配卡。", 403);
    const { id } = me;
    if (action === "pause") {
      await q("UPDATE profiles SET active=0 WHERE id=?", id).run();
      me.active = 0;
    }
    const room = [id, peer].sort().join(":");
    if (
      ["vote", "read", "send"].includes(action) &&
      (!valid(peer, 36) || peer === id)
    )
      return err("请选择其他用户。");
    if (action === "vote") {
      const vote = body.yes === true ? 1 : -1;
      const res = await q(
        `INSERT INTO choices
        SELECT ?,id,? FROM profiles WHERE id=? AND
          (?=-1 OR (active=1 AND ?=1 AND NOT EXISTS (SELECT 1 FROM choices WHERE src=? AND dst=? AND vote=-1)))
        ON CONFLICT(src,dst) DO UPDATE SET vote=excluded.vote WHERE choices.vote=1`,
        id,
        vote,
        peer,
        vote,
        me.active,
        peer,
        id,
      ).run();
      if (!res.meta.changes) return err("对方暂不可匹配。", 409);
    } else if (action === "send" || action === "read") {
      if (action === "send") {
        if (!valid(body.text, 2000))
          return err("消息长度应在 1 到 2000 字之间。");
        const result = await q(
          "INSERT INTO messages(room,sender,body,sent) SELECT ?,?,?,? WHERE " +
            mutual,
          room,
          id,
          body.text.trim(),
          Date.now(),
          id,
          peer,
        ).run();
        if (!result.meta.changes) return err("对话未开启或已结束。", 403);
      }
      if (!(await q("SELECT 1 WHERE " + mutual, id, peer).first()))
        return err("对话未开启或已结束。", 403);
      const rows = await q(
        "SELECT id,sender,body,sent FROM messages WHERE room=? AND id<? ORDER BY id DESC LIMIT 100",
        room,
        Number(body.before) || Number.MAX_SAFE_INTEGER,
      ).all();
      return reply(
        rows.results.reverse().map((row) => {
          const r = row as {
            id: number;
            sender: string;
            body: string;
            sent: number;
          };
          return {
            mine: r.sender === id,
            text: r.body,
            time: r.sent,
            id: r.id,
          };
        }),
      );
    } else if (!["publish", "pause", "feed"].includes(action))
      return err("无效操作。");
    const contacts = await q(
      `SELECT p.id,p.card,a.vote AS mine,b.vote AS theirs,
        CASE WHEN a.vote=1 AND b.vote=1 THEN
          (SELECT MAX(id) FROM messages WHERE room=CASE WHEN p.id<? THEN p.id||':'||? ELSE ?||':'||p.id END)
        END AS last
      FROM profiles p LEFT JOIN choices a ON a.src=? AND a.dst=p.id
      LEFT JOIN choices b ON b.src=p.id AND b.dst=?
      WHERE p.id<>? AND COALESCE(a.vote,0)>=0 AND COALESCE(b.vote,0)>=0 AND
        ((a.vote=1 AND b.vote=1) OR (p.active=1 AND ?=1))
      ORDER BY b.vote DESC,a.vote DESC,p.updated DESC LIMIT 500`,
      id,
      id,
      id,
      id,
      id,
      id,
      me.active,
    ).all();
    const card = JSON.parse(me.card);
    const people = contacts.results
      .map((row) => {
        const p = row as Profile & {
          mine: number;
          theirs: number;
          last: number;
        };
        return {
          ...JSON.parse(p.card),
          id: p.id,
          last: p.last || 0,
          state: p.mine
            ? p.theirs
              ? "friend"
              : "sent"
            : p.theirs
              ? "incoming"
              : "new",
        } as Person;
      })
      .filter(
        (p) =>
          p.state !== "new" ||
          p.tags.includes("求职搭子") === card.tags.includes("求职搭子"),
      )
      .sort((a, b) => affinity(card, b) - affinity(card, a));
    return reply({
      card,
      active: !!me.active,
      people: [
        ...people.filter((p) => p.state !== "new"),
        ...people.filter((p) => p.state === "new").slice(0, 10),
      ],
    });
  } catch (error) {
    return error instanceof SyntaxError
      ? err("请求格式有误。")
      : err("暂时无法连接匹配服务，请稍后重试。", 503);
  }
}
