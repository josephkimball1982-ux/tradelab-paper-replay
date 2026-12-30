# TradeLab — Paper Trading Replay

**AI-assisted engineering portfolio by Joseph Kimball**

TradeLab is a personal educational simulator developed to practice interpreting historical-style market movement, options pricing, risk management and disciplined trade journaling without placing real orders. This public edition extracts the actual offline engine from the private simulator's strategy lab and adds a small browser demonstration. I directed development, defined the desired paper-trading workflow, evaluated behavior, and collaborated with AI coding assistants.

## Try the demo

Open `index.html` in a browser. No install, account, server or data subscription is needed. It starts with 26 revealed fictional daily bars and a fictional $1,000 cash balance. Choose a synthetic option, submit a paper buy limit, advance one bar at a time, and close it at an available modeled bid. Inspect the journal, equity and revealed indicators. The public demo allows one long call or put at a time. The extracted engine also implements multi-leg training strategies, simulated share locks, cash collateral, settlement, and deterministic expiration handling, which the tests exercise.

All series are generated, not historical provider data. The demo neither recommends trades nor places orders. It has no financial-account integration.

## Engineering decisions

- A paper limit buy pays the current modeled ask only if the limit is sufficient; an exit uses an available bid.
- Cash, fees, cost basis and collateral are represented in integer cents where possible.
- A missing quote or invalid expiry results in a hold or explicit error, not a fabricated fill.
- The simulator's strategy engine uses copy-before-command, validates invariants, and keeps an action log for deterministic restoration.
- The UI reveals only a prefix of the series. Indicators and eligible simulated fills at time T depend only on data revealed through T.
- The more extensive internal simulator supports additional views, data import and private hosting; those are intentionally not exposed in this public edition.

## Run verification

Node.js 18+ (built-in test modules only).

```sh
node test_strategy.cjs
node test_expiration.cjs
node test_replay.cjs
```

The first two suites reuse original simulator tests against the extracted pure engine. The third checks that changing unseen future bars cannot alter the displayed chart series, indicator values, or an eligible paper fill at the same visible tick. It also checks missing quotes, insufficient available cash and deterministic journal behavior.

## Files

- `engine.js` — original pure replay and strategy engine extracted from the private strategy-lab HTML script before the UI boundary.
- `index.html` — new, simplified offline portfolio interface.
- `test_strategy.cjs`, `test_expiration.cjs` — original regression assertions with their loader changed to read `engine.js`.
- `test_replay.cjs` — additional blind-replay and paper-order regression checks.

## Limitations

Quotes and Greeks are fictional approximations. The simulator does not model live market liquidity, commissions at a real broker, contractual exercise or assignment processing, tax, or exchange rules in their entirety. Its educational cash and margin constraints are not brokerage rules. Simulated returns are not investment performance and cannot establish future results.

This repository contains no customer data, personal trading history, account credentials, imported datasets, market provider integration, private hosting configuration or executable live trading.
