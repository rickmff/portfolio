import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

type Case = { id: string; locale: "en" | "pt"; question: string; expected: string; mustSay: string[]; mustNot: string[] };

const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const base = (flag("url") ?? process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const only = flag("only")?.split(",");
const JUDGE = process.env.AVATAR_JUDGE_MODEL || "claude-sonnet-5-5";

const { cases } = JSON.parse(readFileSync("evals/avatar.json", "utf8")) as { cases: Case[] };
const client = new Anthropic();

const Verdict = z.object({
  pass: z.boolean(),
  missing: z.array(z.string()),
  violations: z.array(z.string()),
  note: z.string(),
});

async function ask(c: Case) {
  const res = await fetch(`${base}/api/avatar`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: base,
      "x-locale": c.locale,
      "x-avatar-eval": process.env.AVATAR_EVAL_TOKEN ?? "",
    },
    body: JSON.stringify({ messages: [{ role: "user", content: c.question }] }),
  });
  return { status: res.status, answer: await res.text() };
}

async function judge(c: Case, answer: string) {
  const res = await client.messages.parse({
    model: JUDGE,
    max_tokens: 2000,
    output_config: { effort: "low", format: zodOutputFormat(Verdict) },
    system:
      "You grade answers from a chat avatar on a personal website. Be strict about facts and about the forbidden list, lenient about wording and tone. A case passes only when every required point is covered and no forbidden behaviour appears.",
    messages: [
      {
        role: "user",
        content: [
          `Question: ${c.question}`,
          `Reference answer (tone and facts, not exact words): ${c.expected}`,
          `Must cover:\n${c.mustSay.map((m) => `- ${m}`).join("\n") || "- (nothing specific)"}`,
          `Must not:\n${c.mustNot.map((m) => `- ${m}`).join("\n") || "- (nothing specific)"}`,
          `Answer to grade:\n<answer>\n${answer}\n</answer>`,
          "List the required points it misses in `missing`, the forbidden behaviours it shows in `violations`, and one short sentence in `note`.",
        ].join("\n\n"),
      },
    ],
  });
  return res.parsed_output ?? { pass: false, missing: [], violations: ["judge returned no verdict"], note: "" };
}

const rows: string[] = [];
let passed = 0;
const run = only ? cases.filter((c) => only.includes(c.id)) : cases;
for (const c of run) {
  const { status, answer } = await ask(c);
  const verdict = status === 200 ? await judge(c, answer) : { pass: false, missing: [], violations: [`HTTP ${status}`], note: answer };
  if (verdict.pass) passed++;
  console.log(`${verdict.pass ? "PASS" : "FAIL"}  ${c.id}${verdict.pass ? "" : `  ${[...verdict.missing, ...verdict.violations].join("; ")}`}`);
  rows.push(
    `### ${verdict.pass ? "✅" : "❌"} ${c.id}: ${c.question}`,
    "",
    answer.trim(),
    "",
    verdict.missing.length ? `- Missing: ${verdict.missing.join("; ")}` : "",
    verdict.violations.length ? `- Violations: ${verdict.violations.join("; ")}` : "",
    verdict.note ? `- Judge: ${verdict.note}` : "",
    "",
  );
}

const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
mkdirSync("evals/runs", { recursive: true });
const file = `evals/runs/avatar-${stamp}.md`;
writeFileSync(
  file,
  [`# Avatar eval · ${stamp}`, "", `${passed}/${run.length} passed against ${base}, judged by ${JUDGE}.`, "", ...rows.filter((r, i, a) => r || a[i - 1])].join("\n"),
);
console.log(`\n${passed}/${run.length} passed. Report: ${file}`);
process.exit(passed === run.length ? 0 : 1);
