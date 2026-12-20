import { describe, expect, it, vi } from "vitest";
import { createBot, defineModule, engineContext, MemoryTaskQueue, type Bot, type EngineServices } from "@tgstack/bot-engine";
import { BotApi } from "@tgstack/bot-core";
import { fakeApi, fakeStores, msg, TEST_USER } from "@tgstack/bot-core/testing";
import type { Update } from "@tgstack/bot-core";
import { createBotWorker, type BotWorkerOptions } from "../src/index";

// --- rig -------------------------------------------------------------------

function makeBot() {
  const seen: string[] = [];
  const mod = defineModule({
    name: "mm",
    commands: [{ command: "hi", description: { en: "hi" } }],
    register(r) {
      r.onCommand("hi", async (c) => {
        seen.push("hi");
        await c.reply("hello!");
      });
      r.onCommand("boom", async () => {
        throw new Error("handler exploded");
      });
    },
    schedules: {
      "15 5 * * *": async () => {
        seen.push("cron");
      },
    },
    tasks: {
      echo: async (input: { text: string }) => {
        seen.push(`task:${input.text}`);
      },
    },
    routes: [
      {
        method: "GET",
        path: "/things",
        handler: () => new Response(JSON.stringify({ things: 3 }), { headers: { "content-type": "application/json" } }),
      },
    ],
  });
  return { bot: createBot([mod]), seen };
}

function makeWorker(over: Partial<BotWorkerOptions> = {}) {
  const { bot, seen } = makeBot();
  const queue = new MemoryTaskQueue();
  const stores = fakeStores();
  const restore = fakeApi();
  const services: EngineServices = {
    api: new BotApi("111:TEST-NOT-A-REAL-TOKEN"),
    sessions: stores.sessions,
    limiter: stores.limiter,
    users: stores.users,
    queue,
  };
  const worker = createBotWorker({ bot, services, webhookSecret: "sekrit", ...over });
  return { worker, bot, seen, queue, services, restore };
}

const webhookReq = (worker: ReturnType<typeof createBotWorker>, body: unknown, secret = "sekrit"): Request =>
  new Request("https://w.test/tg/webhook", {
    method: "POST",
    headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": secret },
    body: JSON.stringify(body),
  });

const update = (text: string): Update => ({ update_id: 1, message: msg(text) } as unknown as Update);

// --- tests -----------------------------------------------------------------

describe("createBotWorker", () => {
  it("health route answers ok", async () => {
    const { worker } = makeWorker();
    const res = await worker.fetch(new Request("https://w.test/"), {}, { waitUntil: () => {} });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("webhook: wrong secret is 401, no dispatch", async () => {
    const { worker, seen } = makeWorker();
    const res = await worker.fetch(webhookReq(worker, update("/hi"), "wrong"), {}, { waitUntil: () => {} });
    expect(res.status).toBe(401);
    expect(seen).toEqual([]);
  });

  it("webhook: a command update dispatches and answers 200", async () => {
    const { worker, seen } = makeWorker();
    const res = await worker.fetch(webhookReq(worker, update("/hi")), {}, { waitUntil: () => {} });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(seen).toEqual(["hi"]);
  });

  it("webhook: a throwing handler still answers 200 (Telegram would retry otherwise)", async () => {
    const { worker } = makeWorker();
    const res = await worker.fetch(webhookReq(worker, update("/boom")), {}, { waitUntil: () => {} });
    expect(res.status).toBe(200);
  });

  it("webhook: invalid JSON is 400", async () => {
    const { worker } = makeWorker();
    const res = await worker.fetch(
      new Request("https://w.test/tg/webhook", {
        method: "POST",
        headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": "sekrit" },
        body: "{not json",
      }),
      {},
      { waitUntil: () => {} },
    );
    expect(res.status).toBe(400);
  });

  it("module routes mount under /m/<module>", async () => {
    const { worker } = makeWorker();
    const res = await worker.fetch(new Request("https://w.test/m/mm/things"), {}, { waitUntil: () => {} });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ things: 3 });
  });

  it("unknown module routes 404", async () => {
    const { worker } = makeWorker();
    const res = await worker.fetch(new Request("https://w.test/m/mm/nope"), {}, { waitUntil: () => {} });
    expect(res.status).toBe(404);
  });

  it("extra routes mount through opts.routes", async () => {
    const { worker } = makeWorker({
      routes: (router) => router.get("/tg/auth/logout", () => new Response(null, { status: 204 })),
    });
    const res = await worker.fetch(new Request("https://w.test/tg/auth/logout", { method: "POST" }), {}, { waitUntil: () => {} });
    expect(res.status).toBe(405); // registered as GET only
    const ok = await worker.fetch(new Request("https://w.test/tg/auth/logout"), {}, { waitUntil: () => {} });
    expect(ok.status).toBe(204);
  });

  it("queue export exists iff a queue is configured, and runs engine tasks", async () => {
    const noQueue = makeWorker({ bot: makeBot().bot, services: { api: new AbortController() as never, sessions: fakeStores().sessions } });
    expect(noQueue.worker.queue).toBeUndefined();

    const { worker, seen } = makeWorker();
    expect(worker.queue).toBeTypeOf("function");
    const waited: Promise<unknown>[] = [];
    await worker.queue!(
      {
        messages: [
          { body: { name: "echo", input: { text: "ping" }, enqueuedAt: 0 }, ack: async () => {}, retry: async () => {} },
          { body: { name: "echo", input: { text: "pong" }, enqueuedAt: 0 }, ack: async () => {}, retry: async () => {} },
        ],
      } as never,
      {},
      { waitUntil: (p) => void waited.push(p) },
    );
    expect(seen).toEqual(["task:ping", "task:pong"]);
  });

  it("scheduled runs the module job registered on that cron", async () => {
    const { worker, seen } = makeWorker();
    await worker.scheduled({ cron: "15 5 * * *" }, {}, { waitUntil: () => {} });
    expect(seen).toEqual(["cron"]);
  });

  it("scheduled on an unregistered cron is a no-op (logged, not thrown)", async () => {
    const { worker, seen } = makeWorker();
    await expect(worker.scheduled({ cron: "0 12 * * *" }, {}, { waitUntil: () => {} })).resolves.toBeUndefined();
    expect(seen).toEqual([]);
  });

  it("webhookPath and healthPath are configurable", async () => {
    const { worker } = makeWorker({ webhookPath: "/hook", healthPath: "/hp" });
    expect((await worker.fetch(new Request("https://w.test/hp"), {}, { waitUntil: () => {} })).status).toBe(200);
    const miss = await worker.fetch(new Request("https://w.test/tg/webhook", { method: "POST" }), {}, { waitUntil: () => {} });
    expect(miss.status).toBe(404);
  });

  it("webhookSecret can read per-env", async () => {
    const { worker } = makeWorker({ webhookSecret: (env: unknown) => (env as { s?: string }).s });
    const env = { s: "from-env" };
    const ok = await worker.fetch(webhookReq(worker, update("/hi"), "from-env"), env, { waitUntil: () => {} });
    expect(ok.status).toBe(200);
    const bad = await worker.fetch(webhookReq(worker, update("/hi"), "sekrit"), env, { waitUntil: () => {} });
    expect(bad.status).toBe(401);
  });

  it("registers the bot with useBot (currentBot works inside handlers)", async () => {
    const { worker, bot } = makeWorker();
    const { currentBot } = await import("@tgstack/bot-engine");
    await worker.fetch(new Request("https://w.test/"), {}, { waitUntil: () => {} });
    expect(currentBot()).toBe(bot);
    expect(TEST_USER.first_name).toBe("Ada"); // fixture sanity
  });
});
