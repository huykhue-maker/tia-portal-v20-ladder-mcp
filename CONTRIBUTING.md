# Contributing an offline regression

Start with a synthetic example that someone else can run without Siemens software. For instance, use `examples/inspection/suite.json` to see how a short input pulse differs from a sustained signal.

## Reproduce the behavior

Use Node.js 24 from the repository root. No npm packages or PLC connection are needed.

```sh
node server/tia_profile.js --check-readme
npm run test:offline
node server/test-project.js examples/inspection/suite.json --format json
node benchmarks/lad/run.js reference
```

1. Copy the example to a temporary directory. Reduce it to the smallest relevant blocks and one failing case. Include initial values, scan period, input changes, the expected scan and the first observed difference.
2. For a parser change, check the XML-to-DSL round trip and untouched networks. For a simulator change, cover the boundary scan and the following scan. For a change to typed symbols, also run the typed inspection example.
3. Add a test that fails before your fix. Run the commands again and report the revision, OS, Node version, passes, failures and skips. Keep benchmark prompts and suites fixed when comparing results.

### Timer example

Run `node examples/timer/compare.js` to check both XML profiles. If the scenario intentionally changes, inspect the transitions and expected scan boundaries before regenerating the README figure with `node examples/timer/plot.js`. The offline test suite compares the figure with the current simulation.

## Sharing a report or pull request

Include the smallest synthetic fixture, exact command, expected and actual behavior, and relevant version profile. Explain any change to public MCP inputs or outputs. Distinguish simulated results from evidence on a licensed installation. Preserve contributor attribution and license notices.

Remove plant identifiers, project archives, credentials, contact details, raw agent logs and proprietary binaries. For a security concern, use GitHub private vulnerability reporting if enabled. Keep sensitive details out of public issues.

## Scope of review

Offline tests do not cover all Siemens instructions or prove equipment safety. Do not connect a physical controller for a contribution. Keep privileged operations, including reflection and project writes, out of unattended evaluation. Never treat a generated report as authorization for a download.
