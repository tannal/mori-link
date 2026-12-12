export type Card = { name: string; bio: string; tags: string[]; art: number };
export type Person = Card & {
  id: string;
  state: "new" | "incoming" | "sent" | "friend";
  last?: number;
};
export type Msg = { mine: boolean; text: string; time?: number; id?: number };
export type Feed = { card?: Card; active: boolean; people: Person[] };
export const interests = [
  "摄影",
  "电影",
  "音乐",
  "旅行",
  "阅读",
  "徒步",
  "编程",
  "语言学习",
  "美食",
  "游戏",
  "跑步",
  "设计",
  "日常",
  "咖啡",
];
export function shared(a: Card, b: Card) {
  return a.tags.filter((t) =>
    b.tags.some((u) => u.toLowerCase() === t.toLowerCase()),
  );
}
export function affinity(a: Card, b: Card) {
  const terms = (s: string) =>
    new Set(
      s.toLowerCase().match(/[a-z0-9]+|[\u4e00-\u9fff](?=[\u4e00-\u9fff])/g),
    );
  const x = terms(a.bio),
    y = terms(b.bio);
  const common = shared(a, b);
  const sameTrack =
    common.includes("求职搭子") &&
    common.some((t) =>
      [
        "半导体",
        "教育",
        "货运与客运",
        "跨境电商",
        "外语人文艺术",
        "工业供应链与出口",
      ].includes(t),
    );
  return (
    (sameTrack ? 6 : 0) +
    common.length * 3 +
    [...x].filter((t) => y.has(t)).length /
      Math.sqrt((x.size || 1) * (y.size || 1))
  );
}
export async function credential(key: string, origin: string) {
  const enc = new TextEncoder();
  const material = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    "HKDF",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: enc.encode(origin),
      info: enc.encode("mori/social/v1"),
    },
    material,
    256,
  );
  return Array.from(new Uint8Array(bits), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
