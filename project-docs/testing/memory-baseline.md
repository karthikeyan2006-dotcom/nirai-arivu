# Memory baseline

## Status

No valid before/after measurements have been collected yet. The repository
does not contain benchmark results, and this document intentionally leaves
measurements blank instead of inventing them. Run the procedure in
`memory-benchmark.md` with stock Firefox and this build on the same Linux
machine before making a memory improvement claim.

| Scenario | Stock Firefox | Project build | Notes |
| --- | --- | --- | --- |
| Fresh startup idle PSS | Not measured | Not measured | Same clean profile and settle time |
| 1 tab PSS / CPU | Not measured | Not measured | Same URL |
| 5 tabs PSS / CPU | Not measured | Not measured | Same URL set/order |
| 10 tabs PSS / CPU | Not measured | Not measured | Same URL set/order |
| 20 tabs PSS / CPU | Not measured | Not measured | Same URL set/order |
| 50 tabs PSS / CPU | Not measured | Not measured | Same URL set/order |
| Memory after unload | Not measured | Not measured | Record pressure source and unload count |
| Restoration time / PSS | Not measured | Not measured | Time to usable page |

## Configuration known at implementation time

The current uncommitted project configuration enables
`browser.tabs.unloadOnLowMemory`, sets the inactivity eligibility delay to
180000 ms, and sets `dom.ipc.processCount` to 4 and
`dom.ipc.processCount.webIsolated` to 2. The benchmark must report the
effective runtime preferences from about:config because user preferences can
override defaults. Fission and content sandboxing must remain enabled in both
builds.
