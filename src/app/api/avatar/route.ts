import Anthropic from "@anthropic-ai/sdk";
import { checkBotId } from "botid/server";
import { cookies, headers } from "next/headers";
import {
  AVATAR_COOKIE,
  AVATAR_LIMITS,
  AVATAR_MODEL,
  AVATAR_REMINDER,
  LEAK_HOLDBACK,
  LEAK_MARKERS,
  avatarCanary,
  avatarEnabled,
  avatarSystem,
  clientIp,
  newVisitor,
  readVisitor,
  sameSecret,
  signAnswer,
  takeAvatarQuota,
  takeEvalQuota,
  takeNewVisitor,
  validAnswer,
} from "@/lib/avatar";
import { getLocale } from "@/lib/i18n/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Ends the answer; the HMAC of the answer follows it, for the browser to send back as history. */
const SIGNATURE = "\u0000";
/** Tells the browser to drop what it has shown and print the text that follows instead. */
const REPLACE = "\u0001";

const SAY = {
  en: {
    burst: "Slow down a little, one question at a time.",
    visitor: "That's a lot of questions for one day. Come back tomorrow, or find me on LinkedIn.",
    site: "I've talked a lot today and I'm resting for now. Come back tomorrow, or find me on LinkedIn.",
    error: "Something went wrong on my side. Try again in a moment.",
    blocked: "I can't share that. Ask me about my work, projects, writing or books instead.",
    bot: "I couldn't tell you're a person. Reload the page and try again.",
  },
  pt: {
    burst: "Calma, uma pergunta de cada vez.",
    visitor: "Já são muitas perguntas por hoje. Volte amanhã, ou fale comigo no LinkedIn.",
    site: "Já conversei muito hoje e estou descansando. Volte amanhã, ou fale comigo no LinkedIn.",
    error: "Algo deu errado do meu lado. Tente de novo daqui a pouco.",
    blocked: "Isso eu não posso compartilhar. Pergunte sobre meu trabalho, projetos, textos ou livros.",
    bot: "Não consegui confirmar que você é uma pessoa. Recarregue a página e tente de novo.",
  },
};

type Turn = { role: "user" | "assistant"; content: string };
type Incoming = { role?: unknown; content?: unknown; sig?: unknown };

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁠-⁤﻿]/g;
const clean = (s: string, max: number) => s.replace(CONTROL, "").trim().slice(0, max);

/**
 * Keeps the visitor's messages and only the answers this server signed, newest turns last, so
 * the history always alternates and ends on the visitor's question.
 */
function parse(body: unknown): { messages: Anthropic.MessageParam[]; question: string } | null {
  const list = (body as { messages?: unknown } | null)?.messages;
  if (!Array.isArray(list) || list.length > AVATAR_LIMITS.turns * 4) return null;
  const turns: Turn[] = [];
  let question = "";
  for (const m of list as Incoming[]) {
    if (!m || typeof m.content !== "string") continue;
    if (m.role === "user") {
      const content = clean(m.content, AVATAR_LIMITS.messageChars);
      if (content) turns.push({ role: "user", content });
      if (content) question = content;
    } else if (
      m.role === "assistant" &&
      turns[turns.length - 1]?.role === "user" &&
      m.content.length <= AVATAR_LIMITS.answerChars &&
      validAnswer(question, m.content, m.sig)
    ) {
      turns.push({ role: "assistant", content: m.content });
    }
  }
  const merged: Turn[] = [];
  for (const t of turns) {
    const last = merged[merged.length - 1];
    if (last?.role === t.role) last.content = t.role === "user" ? `${last.content}\n\n${t.content}`.slice(0, AVATAR_LIMITS.messageChars * 2) : t.content;
    else merged.push({ ...t });
  }
  while (merged[0]?.role === "assistant") merged.shift();
  const recent = merged.slice(-(AVATAR_LIMITS.turns * 2 - 1));
  if (recent[0]?.role === "assistant") recent.shift();
  if (!recent.length || recent[recent.length - 1].role !== "user") return null;
  return { messages: [...recent, { role: "system", content: AVATAR_REMINDER }], question };
}

const text = (body: string, status = 200) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

/** Clients that say they are a crawler, an agent or a script, by user agent. */
const AUTOMATED =
  /bot|crawl|spider|slurp|scrape|headless|phantom|puppeteer|playwright|selenium|webdriver|curl|wget|httpie|python|requests|aiohttp|axios|node-fetch|undici|go-http|java\/|okhttp|libwww|postman|insomnia|gpt|chatgpt|openai|claude|anthropic|perplexity|cohere|bytespider|ccbot|diffbot|agent/i;

/**
 * Only a browser on the site's own pages may call this. Browsers send the Sec-Fetch headers on
 * every fetch and scripts in a page cannot change them; a client that leaves them out is not a
 * current browser. The Origin must be this host too.
 */
function fromSite(h: Headers) {
  if (h.get("sec-fetch-site") !== "same-origin" || h.get("sec-fetch-mode") !== "cors" || h.get("sec-fetch-dest") !== "empty") return false;
  const ua = h.get("user-agent") ?? "";
  if (!ua.startsWith("Mozilla/5.0") || AUTOMATED.test(ua) || !h.get("accept-language")) return false;
  const origin = h.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === h.get("host");
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (!avatarEnabled()) return text("Not found", 404);
  const h = await headers();
  const evalToken = process.env.AVATAR_EVAL_TOKEN ?? "";
  const evalRun = evalToken.length >= 32 && sameSecret(h.get("x-avatar-eval"), evalToken);
  if (!evalRun && !fromSite(h)) return text("Forbidden", 403);
  if (!(h.get("content-type") ?? "").startsWith("application/json")) return text("Unsupported media type", 415);
  if (Number(h.get("content-length") ?? 0) > AVATAR_LIMITS.bodyBytes) return text("Payload too large", 413);

  const raw = await req.text();
  if (raw.length > AVATAR_LIMITS.bodyBytes) return text("Payload too large", 413);
  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {}
  const parsed = parse(body);
  if (!parsed) return text("Bad request", 400);
  const { messages, question } = parsed;

  const locale = await getLocale();
  const say = SAY[locale];
  if (!evalRun) {
    const verdict = await checkBotId();
    if (verdict.isBot) {
      console.warn("avatar: blocked a bot");
      return text(say.bot, 403);
    }
  }

  const ip = clientIp(h);
  const jar = await cookies();
  let visitor = readVisitor(jar.get(AVATAR_COOKIE)?.value);
  if (!visitor) {
    if (!evalRun && !(await takeNewVisitor(ip))) return text(say.visitor, 429);
    const fresh = newVisitor();
    visitor = fresh.id;
    jar.set(AVATAR_COOKIE, fresh.cookie, { httpOnly: true, secure: true, sameSite: "strict", path: "/api/avatar", maxAge: 60 * 60 * 24 * 30 });
  }
  const quota = evalRun ? await takeEvalQuota() : await takeAvatarQuota(ip, visitor);
  if (quota !== "ok") return text(say[quota], 429);

  const client = new Anthropic({ maxRetries: 1, timeout: 45_000 });
  const system = await avatarSystem(locale);
  const canary = avatarCanary();
  const stream = client.messages.stream({
    model: AVATAR_MODEL,
    max_tokens: AVATAR_LIMITS.maxTokens,
    output_config: { effort: "low" },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral", ttl: "1h" } }],
    messages,
  });

  const encoder = new TextEncoder();
  const body$ = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (s: string) => controller.enqueue(encoder.encode(s));
      let answer = "";
      let sent = 0;
      try {
        for await (const event of stream) {
          if (event.type !== "content_block_delta" || event.delta.type !== "text_delta") continue;
          answer += event.delta.text.replace(/[\u0000\u0001]/g, "");
          const lower = answer.toLowerCase();
          if (lower.includes(canary) || LEAK_MARKERS.some((m) => lower.includes(m.toLowerCase()))) {
            stream.abort();
            console.warn("avatar: blocked a leaking answer");
            answer = say.blocked;
            send(REPLACE + answer);
            sent = answer.length;
            break;
          }
          const safe = answer.length - LEAK_HOLDBACK;
          if (safe > sent) {
            send(answer.slice(sent, safe));
            sent = safe;
          }
        }
        if (answer !== say.blocked && answer.length > sent) {
          send(answer.slice(sent));
          sent = answer.length;
        }
        if (!answer) {
          answer = say.error;
          send(answer);
        }
        const final = answer === say.blocked ? null : await stream.finalMessage().catch(() => null);
        if (final?.stop_reason === "refusal") {
          answer = say.blocked;
          send(REPLACE + answer);
        }
        if (answer.length <= AVATAR_LIMITS.answerChars) send(SIGNATURE + signAnswer(question, answer));
      } catch (error) {
        console.error("avatar", error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : "stream failed");
        if (!answer) send(say.error);
        else if (answer.length > sent) send(answer.slice(sent));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });
  return new Response(body$, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}
