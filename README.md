# codex-wechat-bridge

Personal WeChat bridge with Codex Desktop as the primary engine and OpenAI Responses as the fallback engine.

## Current Scope

- Personal WeChat only
- Single account session
- Direct messages first
- Text receive and text send
- Cursor persistence for incremental polling
- Allowlist policy and duplicate suppression

## Workspace

```text
apps/bridge-daemon
packages/shared
packages/wechat-ilink-adapter
packages/bridge-core
packages/engine-codex-desktop
packages/engine-openai-responses
test/shared
test/wechat
test/core
```

## Quick Start

```bash
npm install
cp .env.example .env
npm run typecheck
npm test
```

## Commands

```bash
npm run wechat:login
npm run wechat:serve
```

`wechat:login` prints the QR code image payload to stdout and stores the confirmed session under `.state/wechat-account.json`.

`wechat:serve` runs one processing cycle:

1. Pull inbound messages from iLink.
2. Filter by `WECHAT_ALLOWED_USERS`.
3. Skip duplicate message ids.
4. Route to Codex Desktop engine or OpenAI fallback.
5. Send the text response back to WeChat.

## Environment

See [.env.example](/Users/liuhan/Documents/Codex/2026-06-06/context7-github-neon-figma-chrome-devtools/codex-wechat-bridge/.env.example).

Important variables:

- `STATE_DIR`: local runtime state directory
- `WECHAT_ALLOWED_USERS`: comma-separated sender ids
- `WECHAT_GROUPS_ENABLED`: reserved for later group support
- `WECHAT_POLL_INTERVAL_MS`: QR login and poll loop interval
- `WECHAT_SEND_DELAY_MS`: reserved send pacing control
- `CODEX_DESKTOP_ENABLED`: `true` uses the Codex engine first
- `OPENAI_API_KEY`: fallback engine credential placeholder

## Status

Implemented now:

- Shared config, logger, retry helper, JSON state store
- QR login flow against iLink endpoints
- Session persistence
- Message polling and text sending
- Bridge coordinator with allowlist and dedupe
- Unit tests for shared, WeChat adapter, and bridge core

Not implemented yet:

- Real Codex Desktop task execution transport
- Real OpenAI Responses API invocation
- Media upload pipeline
- Group conversation support
- Production daemon loop and admin UI
