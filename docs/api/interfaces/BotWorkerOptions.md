[**@tgstack/bot-worker**](../README.md)

***

[@tgstack/bot-worker](../README.md) / BotWorkerOptions

# Interface: BotWorkerOptions\<E\>

Defined in: [index.ts:34](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L34)

## Type Parameters

### E

`E` = `unknown`

## Properties

### bot

> **bot**: `Bot`

Defined in: [index.ts:36](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L36)

The assembled bot: `createBot([myModule, …])`.

***

### healthPath?

> `optional` **healthPath?**: `string`

Defined in: [index.ts:44](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L44)

Default `/` — answers `{ ok: true }`.

***

### routes?

> `optional` **routes?**: (`router`) => `void`

Defined in: [index.ts:46](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L46)

Extra routes (e.g. @tgstack/web-auth's sign-in routes) mounted before the module routes.

#### Parameters

##### router

`Router`\<`E`\>

#### Returns

`void`

***

### services

> **services**: `EngineServices`

Defined in: [index.ts:37](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L37)

***

### webhookMaxBytes?

> `optional` **webhookMaxBytes?**: `number`

Defined in: [index.ts:48](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L48)

Telegram asks for 1 MB max updates.

***

### webhookPath?

> `optional` **webhookPath?**: `string`

Defined in: [index.ts:42](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L42)

Default `/tg/webhook`.

***

### webhookSecret?

> `optional` **webhookSecret?**: `string` \| ((`env`) => `string` \| `null` \| `undefined`)

Defined in: [index.ts:40](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L40)

The webhook secret — compare against Telegram's `X-Telegram-Bot-Api-Secret-Token`.
Read it per request from your bindings: `webhookSecret: (env) => env.TELEGRAM_WEBHOOK_SECRET`.
