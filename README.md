# Ladder testing and MCP for Siemens TIA Portal

Trace physical XML pin groups with `node examples/inspection/wiring.js wires.html`. For your own training exports, add `--wiring` to check-xml. This optional view includes unsupported networks and may reveal signal names.

Inspect one XML file or a directory before replay. Run `node server/check-xml.js examples/inspection/blocks --format html --out intake.html` to see per-file diagnostics in a new report. This checks decoding only.

[Build a six-scan offline lesson](START-HERE.md) with `node examples/inspection/lesson.js lesson.html`. Open the new HTML file and compare a missed check with a delayed output. The interactive lesson is in Vietnamese.

[V3 offline validation](benchmarks/validation/README.md) · [Vietnamese quick start](START-HERE.md) · [Windows lab kit](validation/windows/README.md). This research branch includes synthetic checks. Siemens runtime and hardware validation remain open.

[Tiếng Việt](README.vi.md) · [Tool reference](docs/reference.md) · [LAD benchmark](benchmarks/lad/README.md) · [Contributing](CONTRIBUTING.md)

Read Ladder logic from SimaticML, check proposed changes and replay input sequences one PLC scan at a time. The offline runner uses Node.js. The optional Windows bridge lets an MCP client work with a TIA Portal project through Siemens Openness.

## What happens if a timer misses a cancel pulse?

Suppose a station should signal `Ready` only after a request stays active for 200 ms. A one-scan `Cancel` pulse must restart the delay. The example uses this Ladder expression:

```text
NO(#Request) & NC(#Cancel) => TON(#Delay, PT=T#200ms) => COIL(#Ready)
```

![A 50 ms Cancel pulse at 100 ms delays Ready until 350 ms. Without the Cancel contact, Ready rises at 200 ms.](examples/timer/trace.svg)

The pulse ends at 150 ms. The timer starts again and `Ready` rises at 350 ms. Remove `NC(#Cancel)` and the output rises **150 ms early**. Both versions finish with the output off. A check of the final state alone would miss the error.

### Run the example

Use Node.js 24. No npm packages, API keys, Siemens installation or controller are needed.

On GitHub, choose **Code → Download ZIP** on the branch you are reading, or check out the same branch with Git. Open a terminal in the project root.

```sh
node examples/timer/compare.js
```

Expect one line per XML profile (V16 and V20), each reporting `reference PASS` and `missing Cancel detected`. The [test case](examples/timer/suite.json) checks the signal around the threshold. The plot labels each scan by its start time. Assertions run at the end of that 50 ms scan.

## Test a project offline

```sh
node server/test-project.js examples/inspection/suite.json
node server/test-project.js examples/inspection/suite.json --format html --out reports/inspection.html
node server/test-project.js examples/typed-inspection/suite.json --format json
npm run test:offline
```

Open `reports/inspection.html` locally for the timing diagrams. The inspection and typed-inspection suites each have three cases. To test your own logic, copy a sample directory, replace its XML with sanitized exports, and specify the inputs, expected outputs and scan period in `suite.json`. Keep every block called by the entry block.

| Task | Starting point |
| --- | --- |
| Trace a multi-block call | [Inspection with an FB, an FC and a timer](examples/inspection/suite.json) |
| Check initial values and symbol types | [Data blocks, UDTs and tags](examples/typed-inspection/suite.json) |
| Compare two revisions | [Baseline comparison and JUnit output](docs/reference.md#offline-tests) |
| Evaluate an agent's edits | [Six tasks and six deliberately faulty variants](benchmarks/lad/README.md) |

The reference benchmark replays known solutions. It reports XML and formatted text sizes in UTF-8 bytes. For end-to-end token counts, record the usage reported by the model. A skipped bridge test leaves that integration unverified.

[Check a Bool on every simulated scan](docs/validation/scan-checks.md) with `expectEachScan` in a strict offline project suite. This detects a brief violation even when the endpoint passes.

## Connect an MCP client

For offline review of one trusted suite, use Node 24 with `node server/index.js --offline-review /absolute/path/to/suite.json`. This exposes only `tia_test_ladder_project`. Start with `{}`. For additional failing cases, pass the returned `nextFailureCursor` as `failureCursor`. Each page reruns the suite and checks for a changed report. Use `{"format":"json"}` for full traces. Restart after editing the suite. The full profile below also exposes write operations.

The server speaks JSON-RPC over stdio. For clients that accept an `mcpServers` object, replace the example path with the absolute path to your checkout:

```json
{
  "mcpServers": {
    "tia-ladder": {
      "command": "node",
      "args": ["/absolute/path/to/tia-portal-v20-ladder-mcp/server/index.js"]
    }
  }
}
```

Try `tia_test_ladder_project` with `manifestPath` set to the absolute path of the inspection suite. For a local preview, set `importToTia: false` when generating a block. The MCP server can also write files and change engineering projects. Give clients only the permissions required for the task.

### TIA Portal profiles

<!-- tia-profile:start -->
| MCP Profile | V16 | V20 |
|---|---|---|
| Exposed tools | 29 | 31 |
| Unavailable tools | `tia_cross_reference`, `tia_plcsim_runtime` | — |
<!-- tia-profile:end -->

V20 is the default. For live project access, follow the [Windows bridge setup](docs/reference.md#windows-setup). Use a disposable project copy for integration tests. PLCSIM Advanced requires its own runtime. An offline result cannot establish physical timing or authorize commissioning.

## Development

- [Tool list, Ladder syntax and architecture](docs/reference.md)
- [How to contribute a small regression case](CONTRIBUTING.md)
- [Agent workflow](skill/SKILL.md)

## Maintainer and contributions

[Nguyễn Huy Khuê](https://github.com/huykhue-maker) maintains this project. For engineering and integration questions, contact <huykhue.professional@gmail.com>. Use [GitHub Issues](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/issues) for reproducible bugs and the [private reporting instructions](SECURITY.md) for security concerns.

[nguyenthanhlongxtlctybg-del](https://github.com/nguyenthanhlongxtlctybg-del) contributed [offline previews and rollback](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/1), [project tests through the CLI and MCP](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/2), and [typed regression tests and the initial V16 profile](https://github.com/huykhue-maker/tia-portal-v20-ladder-mcp/pull/3).

Independent project, released under the [MIT license](LICENSE). Siemens does not sponsor or endorse this project. Siemens software requires its own licenses.
