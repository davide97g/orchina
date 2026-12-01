# Orchina

An [Orca](https://www.onorca.dev) plugin that shows your coding-agent subscriptions as kawaii orcas:
the Claude, Codex and Cursor usage windows as dials, your agent sessions and their subagents
swimming in orbit, and what your subscription is worth at API prices.

**[orchina.davideghiotto.it](https://orchina.davideghiotto.it)**

![Orchina in Orca: Claude, Codex and Cursor dials, sessions in orbit, Tokenmaxxing](docs/dashboard.jpg)

## What you get

- **A dial per provider.** The thick ring is Claude's and Codex's 5-hour window (Cursor's monthly
  window), the thin ring the 7-day window. The white hand is now, the dashed arc is where you
  land at reset at your current pace, and the verdict says what to do: **PUSH** (tokens will go
  to waste), **ON PACE**, **SLOW DOWN** (you'll run out before the reset, at the time shown) or
  **MAXED**. Codex reset credits and Cursor's model buckets show under it.
- **A mascot that follows your sessions.** It sleeps when nothing is open, relaxes when sessions
  idle, and shows the verdict while an agent works.
- **Sessions in orbit.** Each session at work is a baby orca circling its provider's dial, and its
  live subagents swim around it as a small pod. Hover for the session's title, project, state,
  cost and context fill; click to open it in Orca. The expand icon shows every session of that
  provider with its subagents.
- **Tokenmaxxing.** The last 30 days of your local Claude Code and Codex transcripts priced at API
  list rates, the multiplier against your subscription (×N) and the estimate at your last 7
  days' pace, plus today, the current 5-hour window, the last 7 days and a 14-day chart.
- **A shareable trading card.** "Save the PNG card" draws a 1080×1350 collectible card with your
  multiplier as HP, your spend as moves (energies are each provider's mark, by share of spend)
  and never your subscription price.
- **Pod.** Every agent session with a coloured state dot (working, needs you, idle, done), its cost
  and context %. Click to open it. Sessions idle for longer than a threshold (2 h by default)
  show as forgotten, with a trash icon that ends them gracefully (`/exit`, `/quit`; the
  conversation stays in history) and one that ends them all. It also reaches sessions whose tab
  was closed while the agent kept running.
- **Where and when.** Your projects by API cost over 7 or 30 days, and a weekday × hour heatmap
  of when you spend, with a hint on when to open a window.
- **Reserve.** A list of "if there's time left" tasks. When a window is about to reset with
  tokens to spare, the card lights up and **Launch** creates a new worktree in that project and
  starts Claude or Codex with the task's prompt.
- **Alerts** (optional): a 5-hour window resetting within 45 minutes with 40%+ left, running out
  before the reset, a Codex reset credit about to expire. Once per window.
- **A status bar item:** `Claude 5h 67% · SLOW DOWN · ×29 subscription`. Click to refresh.

<img src="docs/card.jpg" alt="The shareable Orchina trading card" width="420">

## Install

Needs Orca **1.4.259** or newer (desktop app).

**One click:** with Orca open, open
[`orca://plugins/davide97g.orchina?catalog=https://github.com/davide97g/orchina.git`](orca://plugins/davide97g.orchina?catalog=https://github.com/davide97g/orchina.git)
(this repository is its own catalog, `orca-catalog.json`). Orca shows the install page.

In Orca: **Settings › Plugins › Add plugin › From a Git URL**, paste
`https://github.com/davide97g/orchina`, and approve. Or from a terminal:

```sh
orca plugin install davide97g/orchina
```

Then:

1. Open the panel from the gauge icon in the right sidebar, or create a big view from the tab bar
   **+ › Orchina dashboard** (any `.orchina` file opens as the dashboard).
2. In **Settings › Plugins › Orchina**, set your monthly Claude and Codex price in USD to see the
   multiplier. Until then the card shows dollars only.

The first read of your transcripts takes about a minute on a big history (it reads the last 35
days); after that the scan is cached and only new bytes are read.

## Permissions, and why

Orchina is a `trusted-worker` plugin: its worker is a Node process on your machine with your
user's access. Orca asks you to approve each of these:

| Access | Used for |
| --- | --- |
| `workspace:read`, `agent:read` | your workspaces, the agents in them and their state |
| `workspace:write` | opening a session in Orca on click; reaching a session to close it |
| `terminal:send` | typing `/exit` (or `/quit`) into a forgotten session and closing its terminal |
| `workspace:create`, `agent:launch` | Reserve: a new worktree with its agent and prompt |
| `notifications:show` | the alerts |
| `storage:own`, `settings:own` | the Reserve list, alerts already sent, your settings |

## Data and privacy

Everything stays on your machine. Orchina makes no network requests.

- **Usage windows:** `orca account list --json` (Orca's own rate-limit tracking, the same source
  Orca's status bar uses). Only percentages and reset times are kept, never accounts or tokens.
- **Cost:** your local transcripts, `~/.claude/projects` (`CLAUDE_CONFIG_DIR`) and
  `~/.codex/sessions` (`CODEX_HOME`). Only token counts, model names, project folder names,
  session titles and subagent descriptions are read; message text is never stored.
- **Cache:** offsets and hourly totals in `~/Library/Caches/orchina` (macOS) or
  `~/.cache/orchina`. Delete it any time; it is rebuilt.

## How the cost is computed

Each Claude Code assistant turn and each Codex token-count delta is priced at the API list rate
of its model: uncached input, output, cache reads and cache writes (Claude: 5-minute writes at
1.25× input, 1-hour writes at 2×; OpenAI: the 30-minute write rate). Repeated lines of the same
message are counted once. Prices live in [`src/pricing.ts`](src/pricing.ts) (Anthropic and OpenAI
list prices, December 2026); unknown models fall back to Opus 5.5 or GPT-6.2 Sol.

It is an estimate of what the same tokens would cost on the API, not a bill. **Cursor** keeps no
token counts on disk, so it shows its plan usage but no API price. Gemini is not read yet.

## Development

```sh
orca plugin types .          # writes .orca/types
bun install                  # TypeScript + Node typings for the editor
bunx tsc -p . --noEmit       # typecheck
orca plugin test .           # unit tests (src/*.test.ts)
orca plugin dev load .       # load this folder into Orca (asks for approval)
```

- `src/worker.ts` — the worker: limits, transcript scan, fleet, alerts, Reserve, closing sessions
- `src/cost.ts` — incremental transcript scan, sessions, subagents, projects, heatmap
- `src/pricing.ts`, `src/limits.ts`, `src/model.ts` — prices, Orca's windows, verdicts
- `view/dashboard.ts`, `view/extras.ts` — the panel and the big view, the trading card
- `scripts/preview` — an offline preview in a browser with a real snapshot (`scripts/snapshot.ts`)

The orcas, the trading-card artwork and the foil were made with Codex image generation; the
prompts are in [`art/`](art). Provider marks are from [Simple Icons](https://simpleicons.org);
they are trademarks of their owners and are used only to label each provider.

## License

MIT
