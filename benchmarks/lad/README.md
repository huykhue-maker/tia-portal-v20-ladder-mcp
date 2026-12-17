# LAD Agent Acceptance Benchmark

This benchmark contains six standardized tasks based on common industrial Ladder Logic (LAD) engineering patterns. Each task defines three formal requirements and a fixed strict-symbol test suite covering boundary values, post-release latching state, and same-scan priority rules.

| Task | Focus |
|---|---|
| `motor-latch` | Start/Stop seal-in latch with Stop priority |
| `start-delay` | 200 ms `TON` on-delay with mid-count cancel and restart |
| `batch-counter` | Rising-edge counting, threshold output, and Reset priority |
| `hysteresis` | 70/80 hysteresis deadband with state retention |
| `diverter` | Dual-output selection with Permit and A-over-B priority |
| `quality-call` | FB calling FC with pin wiring and inclusive range boundaries |

## Verify the Reference Benchmark

```powershell
node benchmarks/lad/run.js reference
```

This command generates SimaticML XML offline through the MCP server, executes all six suites, and verifies that one intentional defect mutant per task is caught (`6/6` negative controls). The `reference-replay` report records MCP call count, response bytes, and XML generation + verification wall time.

## Representation size

Run `node benchmarks/lad/run.js reference` and inspect `representation`. The runner measures the reference XML generated over MCP and the text produced by `formatBlock(readBlock(xml, { format: 'dsl' }))`. Both counts use UTF-8 bytes. The text includes block and interface information, network headings, DSL and any reader notes. The size check runs after timing each valid solution and excludes the intentionally broken variants.

On the bundled six tasks (seven blocks, nine editable networks), the totals were **44,886 bytes of XML** and **1,745 bytes of formatted text** on Linux with Node.js 24.24.0. That is 96.1% fewer bytes for these examples. Inspect each block's editable count before interpreting a smaller result. A read-only network may need the original XML for review.

The text omits XML metadata. These figures measure neither tokenizer output nor end-to-end model cost. To compare model usage, run the same tasks with the same model and tool budget and record the actual usage below.

## Benchmark an AI Coding Agent

1. Export prompts via `node benchmarks/lad/run.js prompts`. Keep the reported `benchmarkSha256` and send only each task's `prompt` text to the agent. Hold the task set, model, tool permissions, and revision budget constant when comparing runs.
2. Save each agent submission's XML in its own folder (instruct the agent to generate offline XML with `importToTia: false`). Feed acceptance failures from the suite back to the agent between attempts.
3. Record each attempt in `agent-run.json`. `wallMs` is the elapsed time for that attempt. For `codex exec --json` logs, pass `codexJsonl` to extract token usage and MCP call counts automatically (one log file per attempt), or pass `mcpCalls`, `inputTokens`, `outputTokens`, and `cachedInputTokens` directly.

```json
{
  "benchmarkSha256": "<from prompts command>",
  "tasks": {
    "motor-latch": [
      { "blockDir": "motor-latch/attempt-1/blocks", "wallMs": 5000, "codexJsonl": "motor-latch/attempt-1/events.jsonl" },
      { "blockDir": "motor-latch/attempt-2/blocks", "wallMs": 3000, "codexJsonl": "motor-latch/attempt-2/events.jsonl" }
    ]
  }
}
```

```powershell
node benchmarks/lad/run.js score agent-run.json
```

When both a log and a manual count are provided, they must agree for each measured field. A conflict exits with code 2. Leave unknown usage absent. Keep raw logs private because they may contain prompts or local paths.

XML folders and logs resolve relative to `agent-run.json`. The scorer verifies `benchmarkSha256` before grading and outputs an `agent-record` report with first-pass rate across all 6 tasks, revision counts, total MCP calls/tokens, `verificationMs`, and `timeToPassMs`.

Exit codes: `0` when all tasks pass and all negative controls are caught; `1` when any task fails; `2` on invalid benchmark input or arguments.
