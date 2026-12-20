[**@tgstack/bot-worker**](../README.md)

***

[@tgstack/bot-worker](../README.md) / BotWorker

# Interface: BotWorker\<E\>

Defined in: [index.ts:51](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L51)

## Type Parameters

### E

`E` = `unknown`

## Properties

### bot

> **bot**: `Bot`

Defined in: [index.ts:52](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L52)

## Methods

### fetch()

> **fetch**(`req`, `env`, `ctx`): `Promise`\<`Response`\>

Defined in: [index.ts:53](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L53)

#### Parameters

##### req

`Request`

##### env

`E`

##### ctx

[`WorkerContext`](WorkerContext.md)

#### Returns

`Promise`\<`Response`\>

***

### queue()?

> `optional` **queue**(`batch`, `env`, `ctx`): `Promise`\<`void`\>

Defined in: [index.ts:54](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L54)

#### Parameters

##### batch

`QueueBatch`\<`TaskMessage`\>

##### env

`E`

##### ctx

[`WorkerContext`](WorkerContext.md)

#### Returns

`Promise`\<`void`\>

***

### scheduled()

> **scheduled**(`controller`, `env`, `ctx`): `Promise`\<`void`\>

Defined in: [index.ts:55](https://github.com/keyvanarasteh/bot-worker/blob/master/src/index.ts#L55)

#### Parameters

##### controller

[`ScheduledController`](ScheduledController.md)

##### env

`E`

##### ctx

[`WorkerContext`](WorkerContext.md)

#### Returns

`Promise`\<`void`\>
