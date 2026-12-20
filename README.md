<p align="center">
  <img src="assets/cover.png" alt="@tgstack/bot-worker" width="100%" />
</p>
<!-- COVER_IMAGE_PROMPT: Apple-style minimalist product hero cover (16:9, 1600x900) on a pure #000000 black background: small crisp eyebrow "CLOUDFLARE WORKERS" above a bold tight-tracked #F5F5F7 SF Pro sans-serif title "@tgstack/bot-worker", and below it a minimalist vector hexagon dispatching webhook, queue, and cron lines in crisp white hairlines and #0071E3 Apple blue accent, ultra-clean Apple keynote aesthetic -->

# @tgstack/bot-worker

[![PR checks](https://github.com/keyvanarasteh/bot-worker/actions/workflows/pr.yml/badge.svg)](https://github.com/keyvanarasteh/bot-worker/actions/workflows/pr.yml)
[![Publish](https://github.com/keyvanarasteh/bot-worker/actions/workflows/publish.yml/badge.svg)](https://github.com/keyvanarasteh/bot-worker/actions/workflows/publish.yml)
[![npm](https://img.shields.io/npm/v/@tgstack/bot-worker.svg)](https://www.npmjs.com/package/@tgstack/bot-worker)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![GitHub](https://img.shields.io/github/stars/keyvanarasteh/bot-worker?style=flat)](https://github.com/keyvanarasteh/bot-worker)

Worker entrypoint combining webhook handling, health endpoint, custom routes, queue consumer, and cron triggers via createBotWorker.

## Why

Wiring a @tgstack/bot-core + @tgstack/bot-engine bot with @tgstack/edge security into a Cloudflare Worker fetch/queue/scheduled handler involves repetitive boilerplate. createBotWorker unifies it in one entrypoint.

## Install

```bash
bun add @tgstack/bot-worker
# or
npm install @tgstack/bot-worker
```

## Abilities

| Module / Feature | Description |
| --- | --- |
| `createBotWorker` | Single Worker export for fetch, queue, and scheduled handlers |
| `Webhook & Health` | Hardened Telegram webhook + /health diagnostics endpoint |
| `Edge Security` | Built-in @tgstack/edge router, problem responses, and guards |

## Development

```bash
bun install
bun run typecheck
bun run test
bun run build
```

## Publishing

```bash
npm login
npm publish --access public
```

Or trigger the **Publish Package** GitHub Actions workflow (`.github/workflows/publish.yml`) with npm Trusted Publishing (OIDC) or `NPM_TOKEN`.

## License

MIT License. See [LICENSE](LICENSE).
