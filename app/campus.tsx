import { useState, useEffect } from "react";
import {
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  MapPin,
  Search,
  Sparkles,
  UsersRound,
  NotepadText,
} from "lucide-react";

export type Job = {
  title: string;
  company: string;
  area: string;
  labels: string[];
  url: string;
  topic: string;
  sector: string;
  date: string;
  kind: string;
};
export type Goal = { sector: string; task: string };
export const tasks = ["模拟面试", "简历互评", "交流投递"];
const tabs = ["校园精选", "实习", "应届", "经验不限", "全部岗位", "我的收藏"];
const schools = [
  ["深圳大学", "https://jobszu.jysd.com/"],
  ["南方科技大学", "https://career.sustech.edu.cn/"],
];
function exercise(j: Job) {
  if (/游戏本地化/.test(j.title))
    return "选一个游戏菜单，列出五个界面术语。试着给同一条提示写短版和长版，解释如何兼顾长度限制和语气。";
  if (/翻译|校正|精修/.test(j.title))
    return "选一段公开的双语材料，圈出三处直译不自然的表达。保留原文、修改稿和理由，作为小型作品集。";
  if (/芯片|半导体/.test(j.title) && /销售/.test(j.title))
    return "读一份公开产品规格书，写下三个用于了解客户需求的问题，并试着用一分钟讲清适用场景。";
  if (/展览|策展|新媒体/.test(j.title))
    return "挑一场校园活动，写一段 100 字的活动预告，说明你会给哪些同学看、怎么判断传播效果。";
  return practice[j.sector] || "用两分钟讲清楚一个跟岗位相关的课程项目。";
}
const practice: Record<string, string> = {
  外语人文艺术:
    "选一段 80 字的产品介绍，准备两版面向不同读者的改写。解释一个你主动放弃的措辞。",
  半导体:
    "用一张图介绍一次课程实验。说明你怎样发现异常、缩小排查范围，并验证修正效果。",
  教育: "准备一段三分钟试讲。先问一个能暴露误解的问题，再用例子讲清楚，最后设计一道检查题。",
  跨境电商:
    "挑一个熟悉的商品，描述目标用户。如果浏览量高但成交少，列出两个想验证的原因。",
  货运与客运:
    "模拟一次运输延误，写清需要先核对的节点、替代方案和给客户的回复。",
  工业供应链与出口:
    "选一款产品，整理规格、交期和报价三个方面需要向客户确认的问题。",
};
function Filter({
  label,
  value,
  options,
  set,
}: {
  label: string;
  value: string;
  options: string[];
  set: (s: string) => void;
}) {
  return (
    <label className="jobSelect">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        <option value="">{label}</option>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <ChevronDown />
    </label>
  );
}
function loadMarks(id: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(id) || "[]");
  } catch {
    return [];
  }
}
export default function Campus({
  scope,
  ask,
  pair,
  notify,
  connected,
}: {
  scope: string;
  ask: (text: string) => void;
  pair: (goal: Goal) => void;
  notify: (s: string) => void;
  connected: boolean;
}) {
  const [rows, setRows] = useState<Job[] | null>(null),
    [tab, choose] = useState(0),
    [q, query] = useState("");
  const [sector, filter] = useState(""),
    [level, degree] = useState(""),
    [area, region] = useState(""),
    [limit, more] = useState(15);
  const [focus, detail] = useState(""),
    [task, plan] = useState(tasks[0]);
  const marks = scope + ".bookmarks";
  const [saved, save] = useState<string[]>(() => loadMarks(marks));
  useEffect(() => {
    const change = () => {
      if (location.hash.startsWith("#campus")) {
        filter(location.hash === "#campus/languages" ? "外语人文艺术" : "");
        choose(0);
        query("");
        region("");
        degree("");
        detail("");
      }
    };
    change();
    window.addEventListener("hashchange", change);
    fetch("/jobs.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setRows(Array.isArray(data) ? data : []))
      .catch(() => setRows([]));
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    more(15);
    detail("");
  }, [sector, tab, q, level, area]);
  const jobs = rows || [];
  const sectors = [...new Set(jobs.map((j) => j.sector))].sort();
  const areas = [
    ...new Set(jobs.map((j) => j.area.split("·")[1]).filter(Boolean)),
  ].sort();
  const priority = (j: Job) => j.kind === "实习" || j.kind === "应届";
  const filtered = jobs.filter(
    (j) =>
      (!sector || j.sector === sector) &&
      (!area || j.area.split("·")[1] === area) &&
      (!level || j.labels.includes(level) || j.labels.includes("学历不限")) &&
      q
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((w) =>
          [j.title, j.company, j.area, j.sector, ...j.labels]
            .join(" ")
            .toLowerCase()
            .includes(w),
        ),
  );
  const groups = [
    filtered.filter(priority),
    ...tabs.slice(1, 4).map((t) => filtered.filter((j) => j.kind === t)),
    filtered,
    filtered.filter((j) => saved.includes(j.url)),
  ];
  const list = groups[tab];
  const date = jobs
    .map((j) => j.date)
    .sort()
    .at(-1);
  const book = (j: Job) => {
    const next = saved.includes(j.url)
      ? saved.filter((v) => v !== j.url)
      : [...saved, j.url];
    try {
      localStorage.setItem(marks, JSON.stringify(next));
      save(next);
    } catch {
      notify("本机存储不可用");
    }
  };
  return (
    <div className="campus">
      <div className="board">
        <div className="row between boardTitle">
          <h1>深圳校招与实习</h1>
          <button className="row textBtn" onClick={() => choose(5)}>
            <Bookmark />
            收藏 {saved.length}
          </button>
        </div>
        <p className="subtle">
          {date
            ? "BOSS 直聘 · 最近采集于 " + date + " · 是否在招以原页为准"
            : "浏览高校就业信息和求职练习"}
        </p>
        <div className="schoolLinks row">
          <GraduationCap />
          高校就业网
          {schools.map(([name, url]) => (
            <a
              className="row"
              key={url}
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              {name}
              <ExternalLink />
            </a>
          ))}
        </div>
        <section className="filters">
          <div className="jobSearch row">
            <Search />
            <input
              aria-label="搜索岗位"
              type="search"
              placeholder="搜索岗位、公司或地点"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </div>
          <div className="row selectors">
            <Filter
              label="全部方向"
              value={sector}
              options={sectors}
              set={filter}
            />
            <Filter
              label="全部区域"
              value={area}
              options={areas}
              set={region}
            />
            <Filter
              label="学历要求"
              value={level}
              options={["大专", "本科", "硕士"]}
              set={degree}
            />
          </div>
        </section>
        <div className="jobTabs row">
          {tabs.map((t, i) => (
            <button
              className={tab === i ? "selected" : ""}
              key={t}
              onClick={() => choose(i)}
            >
              {t} <span>{groups[i].length}</span>
            </button>
          ))}
        </div>
        <div className="subtle note">
          {tab === 3
            ? "经验不限不等于接受在校生，请先与招聘方确认。"
            : tab === 4
              ? "包含有工作年限要求的社招岗位。"
              : tab === 5
                ? "收藏仅保存在当前浏览器，不用于匹配。"
                : "精选只收录明确标注实习、在校、应届、校招或毕业届别的岗位。"}
        </div>
        {list.slice(0, limit).map((j) => {
          const expanded = j.url === focus,
            star = saved.includes(j.url);
          return (
            <article
              className={"job " + (expanded ? "expanded" : "")}
              key={j.url}
            >
              <div className="jobLine">
                <button
                  className="jobBody"
                  onClick={() => detail(expanded ? "" : j.url)}
                  aria-expanded={expanded}
                >
                  <div className="jobName">
                    <b>{j.title}</b>
                    {priority(j) && <span>{j.kind}</span>}
                  </div>
                  <div className="jobMeta row">
                    <strong>{j.company}</strong>
                    <span className="row">
                      <MapPin />
                      {j.area.replace("深圳·", "")}
                    </span>
                    <span>{j.labels.join(" · ")}</span>
                  </div>
                </button>
                <button
                  className={"icon bookmark " + (star ? "purple" : "")}
                  aria-label={(star ? "取消收藏" : "收藏") + j.title}
                  onClick={() => book(j)}
                >
                  {star ? <BookmarkCheck /> : <Bookmark />}
                </button>
                <button
                  className="details row"
                  onClick={() => detail(expanded ? "" : j.url)}
                >
                  {expanded ? "收起" : "准备申请"}
                  <ChevronRight />
                </button>
              </div>
              {expanded && (
                <section className="jobPrep">
                  <div className="row between">
                    <span className="row">
                      <NotepadText />
                      投递前先确认
                    </span>
                    <a
                      href={j.url}
                      rel="noreferrer"
                      target="_blank"
                      className="row"
                    >
                      查看原岗位
                      <ExternalLink />
                    </a>
                  </div>
                  <p>
                    核实是否接受你的毕业届别、工作地点、到岗时间及薪酬。
                    {j.kind === "实习"
                      ? "确认每周出勤天数、最短实习期和返校安排。"
                      : "问清工作年限要求及投递截止日。"}
                    岗位采集于 {j.date}。
                  </p>
                  <b>今天的练习</b>
                  <p>{exercise(j)}</p>
                  <button
                    className="row textBtn"
                    onClick={() =>
                      ask(
                        "请帮我准备「" +
                          j.company +
                          " · " +
                          j.title +
                          "」的申请。现有信息仅包括" +
                          j.area +
                          "、" +
                          j.labels.join("、") +
                          "。先向我询问专业、毕业时间和一段项目经历，然后做一次逐题模拟面试。不要编造职位要求或我的经历。",
                      )
                    }
                  >
                    <Sparkles />
                    {connected ? "和 Mori 模拟面试" : "生成面试练习提示词"}
                  </button>
                  <div className="pairline">
                    <b className="row">
                      <UsersRound />
                      找同方向的求职搭子
                    </b>
                    <p>
                      先选一件能一起做的小事。仅在你确认匹配卡后公开方向和目标，不包含公司名和投递记录。
                    </p>
                    <div className="row pairtools">
                      <div className="row">
                        {tasks.map((t) => (
                          <button
                            className={task === t ? "selected" : ""}
                            key={t}
                            onClick={() => plan(t)}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <button
                        className="primary"
                        onClick={() => pair({ sector: j.sector, task })}
                      >
                        预览匹配卡
                      </button>
                    </div>
                  </div>
                </section>
              )}
            </article>
          );
        })}
        {!rows ? (
          <div className="center">正在读取岗位…</div>
        ) : !list.length ? (
          <div className="center blankJobs">
            {!jobs.length
              ? "暂未导入本地岗位，可以先浏览上方高校就业网。"
              : tab === 5
                ? "暂无符合条件的收藏。"
                : "没有符合条件的岗位。"}
            <button
              className="textBtn"
              onClick={() => {
                filter("");
                region("");
                degree("");
                query("");
                choose(0);
              }}
            >
              重置筛选
            </button>
          </div>
        ) : null}
        {list.length > limit && (
          <button
            className="secondary wide"
            onClick={() => more((n) => n + 20)}
          >
            查看更多岗位
          </button>
        )}
      </div>
    </div>
  );
}
