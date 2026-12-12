import {
  interests,
  shared,
  type Card,
  type Feed,
  type Msg,
  type Person,
} from "./shared.ts";
export const empty: Card = { name: "小满", bio: "", art: 7, tags: [] };
export const demo: Feed = {
  active: true,
  card: {
    ...empty,
    tags: ["摄影", "阅读", "音乐", "徒步"],
    bio: "喜欢周末在城里散步，随手拍照，也想听听你最近在循环的歌。",
  },
  people: [
    {
      id: "pine",
      name: "山野来信",
      art: 0,
      bio: "周末去山里走走，用胶片记录沿途的光。",
      tags: ["徒步", "摄影", "旅行"],
      state: "friend",
      last: 2,
    },
    {
      id: "sun",
      name: "落日橘子",
      art: 1,
      bio: "下班路上总想追着日落跑。喜欢小众电影和独立音乐。",
      tags: ["电影", "摄影", "音乐"],
      state: "friend",
      last: 1,
    },
    {
      id: "night",
      name: "半颗星球",
      art: 2,
      bio: "喜欢科幻小说和深夜电台，准备自学西班牙语。",
      tags: ["阅读", "语言学习"],
      state: "friend",
    },
    {
      id: "blue",
      name: "海盐汽水",
      art: 3,
      bio: "在学用手机拍海，每周末沿着海岸线散步，想交换彼此城市的风景。",
      tags: ["摄影", "徒步", "日常"],
      state: "incoming",
    },
    {
      id: "rain",
      name: "青苔",
      art: 5,
      bio: "想找人每周交换一首好歌，顺便聊聊最近读到的书。",
      tags: ["音乐", "阅读", "咖啡"],
      state: "new",
    },
    {
      id: "fox",
      name: "桃子电台",
      art: 4,
      bio: "喜欢用电影学外语，也在找一起学编程的伙伴。",
      tags: ["编程", "语言学习", "电影"],
      state: "new",
    },
  ],
};
export const demoMessages: Record<string, Msg[]> = {
  pine: [
    { mine: false, text: "上次说的那条山路，我今天去走了，日落特别好看。" },
    { mine: true, text: "有拍到好看的照片吗？" },
    { mine: false, text: "有！我带了胶片机。你平时喜欢拍风景还是街景？" },
  ],
  sun: [
    {
      mine: false,
      text: "这两天一直在循环听《海浪》，你最近有什么单曲推荐吗？",
    },
  ],
  night: [
    {
      mine: false,
      text: "刚刚读完《献给阿尔吉侬的花束》，想找个人聊聊结尾。你读过吗？",
    },
  ],
};
export const samples = [
  "周末一个人可以去哪儿",
  "想学一门新的语言",
  "关于理想的友谊",
  "最近在听的独立音乐",
];
export const subjects = [
  "想找个聊得来的朋友",
  "分享今天的小事",
  "找个兴趣搭子",
];
export function detect(text: string) {
  const extra = Object.entries({
    摄影: /拍|相机/,
    音乐: /歌|乐队/,
    徒步: /爬山|散步/,
    电影: /影|剧/,
    阅读: /书/,
    语言学习: /语|口语/,
    编程: /代码|开发|Rust/i,
  });
  return interests
    .filter(
      (t) =>
        text.includes(t) || extra.some(([k, re]) => k === t && re.test(text)),
    )
    .slice(0, 6);
}
export function rehearsal(text: string) {
  if (/你好|嗨|hello|^hi/i.test(text))
    return "嗨，我是 Mori。今天有没有一个瞬间，让你特别想找个人分享？";
  if (/朋友|友谊|搭子|匹配|认识/.test(text))
    return "如果现在就能约这位新朋友做一件事，你想一起去哪里，或者聊些什么？我可以根据你的想法整理一张匹配卡。";
  if (/语言|口语/.test(text))
    return "你更想认识一个能陪你练口语的人，还是和你从零开始、互相打气的同学？";
  if (/周末|散步/.test(text))
    return "可以挑一个平时路过却没进去过的街区，带着相机走到日落。你喜欢独自探索，还是想找个步调相近的搭子？";
  if (/音乐|歌/.test(text))
    return "有哪首歌是你听到第一句就想分享给别人的？我们可以从交换一首歌开始认识新朋友。";
  if (/难过|累|不开心|焦虑/.test(text))
    return "辛苦了。你想先把今天最累的那一刻讲给我听，还是想一起想想怎么让明天轻松一点？";
  const topic = detect(text)[0];
  return topic
    ? "关于" +
        topic +
        "，最近有什么让你特别着迷的地方？也许我能介绍一位同好给你。"
    : "我在听。关于「" +
        text.slice(0, 26) +
        "」，你最想和别人分享的部分是什么？";
}
export function intro(card: Card, p: Person) {
  const match = shared(card, p);
  if (match.includes("求职搭子"))
    return (
      "你们都在找求职搭子。" +
      (match.length > 1
        ? "共同方向或目标有" +
          match.filter((x) => x !== "求职搭子").join("、") +
          "。"
        : "可以先交换各自的求职目标。")
    );
  return match.length
    ? "你们都喜欢" + match.join("、") + "。可以从最近的一次体验聊起。"
    : "你们的兴趣各有不同，试试交换一件最近让自己开心的小事。";
}
export function opener(card: Card, p: Person) {
  const common = shared(card, p);
  if (common.includes("求职搭子")) {
    if (common.includes("简历互评"))
      return "嗨！要不要各选一段去掉个人信息的项目经历，给对方一条修改建议？";
    if (common.includes("模拟面试"))
      return "嗨！要不要一起练 15 分钟面试？我们轮流做一分钟自我介绍，再互相追问一个项目细节。";
    return "嗨！你最近在看哪类岗位？我想交换一下各自筛选岗位的方法。";
  }
  const t = shared(card, p)[0] || p.tags[0];
  const prompts: Record<string, string> = {
    摄影: "如果只能选一张最近拍的照片，你会选哪一张？",
    音乐: "如果要用一首歌介绍自己，你会选哪首？",
    阅读: "最近读过的书里，有哪一句你特别想分享？",
    徒步: "你最喜欢哪条徒步路线？我正想找个周末去走走。",
    电影: "最近有让你看完还惦记着的电影吗？",
  };
  return (
    "嗨，" +
    p.name +
    "！" +
    (prompts[t] || "看到你喜欢" + t + "，想听听你是怎么入坑的。")
  );
}
export async function deep(
  key: string,
  model: string,
  system: string,
  msgs: Msg[],
  signal?: AbortSignal,
) {
  let res: Response;
  try {
    res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      redirect: "error",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        thinking: { type: "disabled" },
        max_tokens: 900,
        messages: [
          { role: "system", content: system },
          ...msgs.slice(-24).map((m) => ({
            role: m.mine ? "user" : "assistant",
            content: m.text,
          })),
        ],
      }),
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(60000)])
        : AbortSignal.timeout(60000),
    });
  } catch {
    throw new Error(
      signal?.aborted
        ? "已停止生成"
        : "无法直连 DeepSeek，请检查网络和浏览器跨域限制。",
    );
  }
  if (!res.ok)
    throw new Error(
      (
        {
          401: "DeepSeek Key 无效，请重新连接。",
          402: "DeepSeek 余额不足。",
          429: "请求过于频繁，请稍后再试。",
        } as Record<number, string>
      )[res.status] || "DeepSeek 请求失败 (" + res.status + ")",
    );
  const reply = (
    (await res.json()) as any
  ).choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error("DeepSeek 没有返回内容，请重试。");
  return reply as string;
}
