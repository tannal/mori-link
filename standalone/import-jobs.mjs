import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Keep only display fields and a canonical listing URL. Never export the full raw row.
export function importJobs(input) {
  const byURL = new Map();
  for (const line of input.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    const { t, co, loc, tags, url, q, g, at } = JSON.parse(line);
    if (
      ![t, co, loc, url, q, g, at].every(
        (x) => typeof x === "string" && x.trim(),
      ) ||
      !Array.isArray(tags) ||
      !tags.every((x) => typeof x === "string") ||
      !/^https:\/\/www\.zhipin\.com\/job_detail\/[a-zA-Z0-9_~-]+\.html$/.test(
        url,
      ) ||
      !/^深圳(?:·|$)/.test(loc) ||
      !Number.isFinite(Date.parse(at))
    )
      continue;
    const date = new Date(Date.parse(at) + 8 * 3600000)
      .toISOString()
      .slice(0, 10);
    const kind = /实习/.test(t)
      ? "实习"
      : /应届|校招|毕业生|在校|(?:2[6-9]|30)届/.test(t + tags.join(" "))
        ? "应届"
        : tags.includes("经验不限")
          ? "经验不限"
          : tags.some((t) => /天\/周/.test(t))
            ? "待核实"
            : "其他";
    const row = {
      title: t,
      company: co,
      area: loc,
      labels: tags,
      url,
      topic: q,
      sector: g,
      date,
      kind,
    };
    if (!byURL.has(url) || date >= byURL.get(url).date) byURL.set(url, row);
  }
  const rows = [...byURL.values()];
  if (!rows.length) throw Error("没有可导入的深圳职位，请核对字段与原文链接。");
  return rows;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  if (!process.argv[2])
    throw Error("usage: node standalone/import-jobs.mjs input.jsonl");
  const jobs = importJobs(readFileSync(process.argv[2], "utf8"));
  console.log(
    jobs.length,
    Object.fromEntries(
      Object.entries(Object.groupBy(jobs, (x) => x.kind)).map(([key, rows]) => [
        key,
        rows.length,
      ]),
    ),
  );
  writeFileSync("public/jobs.json", JSON.stringify(jobs));
}
