# Public npm / Bun Plan: `@tgstack/bot-worker`

- **Source**: `packages/bot-worker`
- **Tier**: 2 (Bot framework ecosystem)
- **Internal dependencies**: `@tgstack/bot-core`, `@tgstack/bot-engine`, `@tgstack/edge`

## Why publish
`createBotWorker` entrypoint combining webhook handling, health endpoint, custom routes, queue consumer, and cron triggers into a single Worker export.

## Publish checklist
- [ ] Publish `@tgstack/bot-core`, `@tgstack/bot-engine`, and `@tgstack/edge` first.
- [ ] Write a dedicated `packages/bot-worker/README.md`.
- [ ] Add `license` (`MIT`), `keywords`, `homepage`, and `description` in `tools/publish-prep.mjs`.
- [ ] Emit `dist/*.js` + `dist/*.d.ts`.
- [ ] Set `publishConfig: { "registry": "https://registry.npmjs.org", "access": "public" }`.
