# Check a Bool after every simulated scan

A step such as the following asks whether the valve stays off for five scans, including the first and last. A final `expect` alone could miss a pulse.

```json
{
  "strictSymbols": true,
  "entry": "FB_Return",
  "cases": [{
    "name": "No second actuation on return",
    "scanMs": 50,
    "watch": ["#Rotate"],
    "steps": [{
      "set": {"#Sensor": true, "#Returning": true},
      "run": 5,
      "expectEachScan": {"#Rotate": false}
    }]
  }]
}
```

Save the suite alongside a `blocks/` directory with matching exported LAD XML. Run `node server/test-project.js suite.json` or pass the absolute manifestPath to `tia_test_ladder_project` with no live parameter. No baseline or watch is required for the check. Use watch for a waveform or to compare all observed transitions with a baseline. An old project runner rejects the new step field.

- Use strictSymbols, a positive integer scan count and a non-empty map of declared scalar Bool names to JSON true or false. Arrays, slices, until in the same step and duration strings for run are excluded. Explicitly initialize retained values if the logic might leave them undefined. Missing samples produce an error. The test does not prove the program wrote a value if the test itself provided it.
- set applies before execution. Sampling occurs after the entire entry block. expect still tests the endpoint. In JSON each key gets one eachScan record with samples, violations, expected and actual. scan (1-based in the case) and t (end ms) identify the first violation or the last successful sample. Trace changes carry scan **start** timestamps. Summary reports eachScanSignalSamples over executed candidate cases. A failed requirement is a failed case. No samples are inferred from the waveform.
- Limited to offline project tests. Unsupported for live snapshot requests, prepare_download, dry-run and PLCSIM wall-clock verification. Do not translate a run into a wall-clock wait and call it equivalent. A matched baseline can still fail a requirement. Only watched signals have full trace comparison.
- Assumptions are a fixed scan period and ordered execution. No sub-scan pulses, interrupts, real I/O, power-cycle retention or safety validation. Motion is approximate. Validate against the actual CPU and software configuration under a separate approved test plan.

## Model changes and references

Reviewed Siemens V20 LAD documentation on 2026-12-27 for [TON](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/timer-operations-s7-1200-s7-1500/ton-generate-on-delay-s7-1200-s7-1500), [TP](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/timer-operations-s7-1200-s7-1500/tp-generate-pulse-s7-1200-s7-1500), [TOF](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/timer-operations-s7-1200-s7-1500/tof-generate-off-delay-s7-1200-s7-1500), [TONR](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/timer-operations-s7-1200-s7-1500/tonr-time-accumulator-s7-1200-s7-1500) and [CTUD](https://docs.tia.siemens.cloud/r/en-us/v20/lad-s7-1200-s7-1500/counter-operations-s7-1200-s7-1500/ctud-count-up-and-down-s7-1200-s7-1500).

A preset no longer follows PT changes on each scan of an active interval. The TP model holds its pulse through input changes. TONR counts up to the falling edge and discards elapsed time on reset. The first enabled scan with IN high starts at zero after reset. CTUD cancels simultaneous rising edges even at the upper limit. These choices can change previous test outcomes. Hold PT constant during each interval for portability. Dynamic presets, reset release with IN held high, timer field reads between calls, exact ET boundaries and V16 equivalence require independent Siemens traces.

On the first violation, lastWrite gives the last observed direct write in that scan as block and 1-based network. For a CALL output assignment it identifies the caller. A null value can indicate retained or implicit state such as a timer field. Inspect upstream inputs before assigning a root cause.
