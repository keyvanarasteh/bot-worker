/**
 * @tgstack/bot-worker — the whole worker from a bot: `export default
 * createBotWorker({ bot, services, webhookSecret })`. Ported from workers-lab
 * `engine/worker.ts` (createWorker); the workers-lab endpoint model
 * (`/tg/api/:name` + EndpointContext) has no engine counterpart — a module's
 * HTTP surface is its `routes` (mounted under `/m/<module>`), and web sign-in
 * routes come from @tgstack/web-auth, mounted by the consumer.
 *
 *   POST <webhookPath>      Telegram → the bot (secret token checked)
 *   GET  /                  health (`{ ok: true }`)
 *   *    /m/<module>/<path> a module's own routes (authenticate them yourself)
 *   queue                   engine task runner (only when `services.queue` is set)
 *   scheduled               cron fan-out — pass every cron in wrangler `triggers.crons`
 *
 * The return value satisfies Cloudflare's `ExportedHandler` structurally; no
 * Cloudflare import. The bot is registered with `useBot` (one bot per worker).
 */
import { dispatchUpdate, verifyWebhookSecret, SECRET_TOKEN_HEADER, readJsonWithLimit, createLogger } from '@tgstack/bot-core';
import type { Update } from '@tgstack/bot-core';
import { json, Router, type Handler } from '@tgstack/edge';
import { engineContext, runSchedules, runBatch, useBot, type Bot, type EngineServices, type QueueBatch, type TaskMessage } from '@tgstack/bot-engine';

export const NAME = '@tgstack/bot-worker';
export const VERSION = '0.1.0';

/** The Workers runtime shapes, declared structurally. */
export interface WorkerContext {
  waitUntil(promise: Promise<unknown>): void;
}
export interface ScheduledController {
  cron: string;
}

export interface BotWorkerOptions<E = unknown> {
  /** The assembled bot: `createBot([myModule, …])`. */
  bot: Bot;
  services: EngineServices;
  /** The webhook secret — compare against Telegram's `X-Telegram-Bot-Api-Secret-Token`.
   * Read it per request from your bindings: `webhookSecret: (env) => env.TELEGRAM_WEBHOOK_SECRET`. */
  webhookSecret?: string | ((env: E) => string | undefined | null);
  /** Default `/tg/webhook`. */
  webhookPath?: string;
  /** Default `/` — answers `{ ok: true }`. */
  healthPath?: string;
  /** Extra routes (e.g. @tgstack/web-auth's sign-in routes) mounted before the module routes. */
  routes?: (router: Router<E>) => void;
  /** Telegram asks for 1 MB max updates. */
  webhookMaxBytes?: number;
}

export interface BotWorker<E = unknown> {
  bot: Bot;
  fetch(req: Request, env: E, ctx: WorkerContext): Promise<Response>;
  queue?(batch: QueueBatch<TaskMessage>, env: E, ctx: WorkerContext): Promise<void>;
  scheduled(controller: ScheduledController, env: E, ctx: WorkerContext): Promise<void>;
}

export function createBotWorker<E = unknown>(opts: BotWorkerOptions<E>): BotWorker<E> {
  const { bot, services } = opts;
  useBot(bot); // one bot per worker — module code can resolve it with currentBot()
  const logger = createLogger('worker');
  const webhookPath = opts.webhookPath ?? '/tg/webhook';
  const healthPath = opts.healthPath ?? '/';

  const router = new Router<E>();
  router.get(healthPath, () => json({ ok: true }));

  const secretOf = (env: E): string | undefined | null =>
    typeof opts.webhookSecret === 'function' ? opts.webhookSecret(env) : opts.webhookSecret;

  const webhook: Handler<E> = async (req, env, ctx) => {
    if (!verifyWebhookSecret(req.headers.get(SECRET_TOKEN_HEADER), secretOf(env))) return json({ ok: false }, { status: 401 });
    const update = await readJsonWithLimit<Update>(req, opts.webhookMaxBytes ?? 1_000_000);
    if (!update) return json({ ok: false }, { status: 400 });
    // dispatchUpdate routes every kind (commands via handleMessage, buttons, inline, …)
    // inside an error boundary: a failing handler logs, the answer stays 200, so
    // Telegram does not retry-storm.
    await dispatchUpdate(bot.registry, update, engineContext(bot, services, { waitUntil: (p) => ctx.waitUntil(p) }));
    return json({ ok: true });
  };
  router.post(webhookPath, webhook);

  opts.routes?.(router);
  for (const r of bot.routes) {
    router.on(r.method, `/m/${r.module}${r.path}`, r.handler as Handler<E>);
  }

  return {
    bot,
    fetch: (req, env, ctx) => router.handle(req, env, ctx),
    // no queue configured → no queue export (the engine refuses runs without one anyway)
    ...(services.queue
      ? { queue: (batch: QueueBatch<TaskMessage>, env: E, ctx: WorkerContext) => runBatch(bot, services, batch, (p) => ctx.waitUntil(p)) }
      : {}),
    scheduled: async (controller, env, ctx) => {
      try {
        await runSchedules(bot, services, { cron: controller.cron }, (p) => ctx.waitUntil(p));
      } catch (err) {
        logger.error('scheduled failed', { cron: controller.cron, error: err instanceof Error ? err.message : String(err) });
      }
    },
  };
}
