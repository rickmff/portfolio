import Anthropic from "@anthropic-ai/sdk";
import { headers } from "next/headers";
import { AVATAR_LIMITS, AVATAR_MODEL, avatarEnabled, avatarSystem, takeAvatarQuota } from "@/lib/avatar";
import { getLocale } from "@/lib/i18n/server";

export const runtime = "nodejs";
export const maxDuration = 60;

type Turn = { role: "user" | "assistant"; content: string };

const BUSY = {
  en: {
    visitor: "That's a lot of questions for one day. Come back tomorrow, or find me on LinkedIn.",
    site: "I've talked a lot today and I'm resting for now. Come back tomorrow, or find me on LinkedIn.",
    error: "Something went wrong on my side. Try again in a moment.",
  },
  pt: {
    visitor: "Já são muitas perguntas por hoje. Volte amanhã, ou fale comigo no LinkedIn.",
    site: "Já conversei muito hoje e estou descansando. Volte amanhã, ou fale comigo no LinkedIn.",
    error: "Algo deu errado do meu lado. Tente de novo daqui a pouco.",
  },
};

function parse(body: unknown): Turn[] | null {
  if (!body || typeof body !== "object" || !Array.isArray((body as { messages?: unknown }).messages)) return null;
  const turns = (body as { messages: unknown[] }).messages
    .filter(
      (m): m is Turn =>
        !!m &&
        typeof m === "object" &&
        ((m as Turn).role === "user" || (m as Turn).role === "assistant") &&
        typeof (m as Turn).content === "string",
    )
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, m.role === "user" ? AVATAR_LIMITS.messageChars : 4000) }))
    .filter((m) => m.content);
  const firstUser = turns.findIndex((m) => m.role === "user");
  const recent = turns.slice(firstUser < 0 ? turns.length : firstUser).slice(-AVATAR_LIMITS.turns * 2);
  const start = recent.findIndex((m) => m.role === "user");
  const out = start < 0 ? [] : recent.slice(start);
  return out.length && out[out.length - 1].role === "user" ? out : null;
}

const text = (body: string, status = 200) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!avatarEnabled()) return text("Not found", 404);
  const h = await headers();
  const origin = h.get("origin");
  if (origin && new URL(origin).host !== h.get("host")) return text("Forbidden", 403);

  const turns = parse(await req.json().catch(() => null));
  if (!turns) return text("Bad request", 400);

  const locale = await getLocale();
  const say = BUSY[locale];
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const token = process.env.CONTENT_API_TOKEN;
  const evalRun = Boolean(token) && h.get("x-avatar-eval") === token;
  const quota = evalRun ? "ok" : await takeAvatarQuota(ip);
  if (quota !== "ok") return text(say[quota], 429);

  const client = new Anthropic();
  const system = await avatarSystem(locale);
  const stream = client.messages.stream({
    model: AVATAR_MODEL,
    max_tokens: AVATAR_LIMITS.maxTokens,
    output_config: { effort: "low" },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral", ttl: "1h" } }],
    messages: turns,
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let wrote = false;
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            wrote = true;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        if (!wrote) controller.enqueue(encoder.encode(say.error));
      } catch (error) {
        console.error("avatar", error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
        if (!wrote) controller.enqueue(encoder.encode(say.error));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
