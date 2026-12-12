import test from "node:test";
import assert from "node:assert/strict";
import { importJobs } from "../standalone/import-jobs.mjs";
test("student eligibility needs explicit evidence, including combined cohorts", () => {
  const row = {
    t: "翻译",
    tags: ["经验不限", "本科"],
    co: "测试",
    loc: "深圳",
    at: "2026-05-10T18:00:00Z",
    q: "英语",
    g: "语言",
    salary: "x",
    secret: "hidden",
  };
  const make = (id, overrides = {}) =>
    JSON.stringify({
      ...row,
      url: "https://www.zhipin.com/job_detail/" + id + ".html",
      ...overrides,
    });
  const data = importJobs(
    [
      make(1),
      make(1),
      make(2, { t: "27/28届" }),
      make(3, { tags: ["5天/周", "3个月"] }),
      make(4, { t: "应届实习生" }),
      make(5, { url: "javascript:void(0)" }),
      make(6, { tags: ["在校/应届"] }),
    ].join("\n"),
  );
  assert.deepEqual(
    data.map((x) => x.kind),
    ["经验不限", "应届", "待核实", "实习", "应届"],
  );
  assert.equal(data[0].date, "2026-05-11");
  assert.ok(!JSON.stringify(data).includes("hidden") && !("salary" in data[0]));
});
