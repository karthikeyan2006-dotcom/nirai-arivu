# Memory benchmark procedure

## Requirements

Run on the same Linux x86_64 host, with the same desktop session, display
configuration, power mode, Firefox profile state, network, and binary build
type. Use a fresh profile for each stock/project pair or restore the same
profile snapshot. Keep extensions and background applications identical.
Do not compare runs with different sites, content, or cache state.

Use a fixed URL list under your control. For a repeatable local workload, serve
the same static pages from one local HTTP server; for real-site workloads, save
the exact URL list and run time. Avoid personalized or frequently changing
pages. Open the same URLs in the same order and wait the same fixed interval
(recommended: 60 seconds after the final load) before sampling.

## Run

1. Start the browser with a clean profile and record build ID, kernel, total
   RAM, desktop environment, and the URL set. Record the browser parent PID
   (`pgrep -a firefox`; select the top-level browser process, not a content
   child).
2. For 1, 5, 10, 20, and 50 tabs, close all tabs and open exactly that many
   workload URLs. Keep one tab selected. Wait the same settling interval.
3. Capture baseline `about:memory` and `about:processes` reports. Save the
   about:memory report using its **Measure and save** control. Record the
   visible tab/process mapping from about:processes when available.
4. Take a Linux snapshot:

   ```sh
   python3 project-docs/testing/memory-benchmark.py \
     --root-pid BROWSER_PID --tabs 20 --phase before-unload \
     --pressure unknown --output results.jsonl
   ```

   Replace the tab count and phase for each observation. The script captures
   browser-tree PSS/RSS from `/proc/*/smaps_rollup`, per-process RSS/PSS, CPU
   over the sampling interval, and system `MemAvailable`. It sums PSS across
   Firefox's descendants; this is an estimate for the browser process tree.
5. For unload measurements, first sample `before-unload`, then trigger normal
   system memory pressure in a controlled test environment or use the
   `about:unloads` **Unload** control to exercise a selected tab. Record the
   actual pressure source and unloaded-tab count. Wait the same settling
   interval and sample `after-unload`. Do not use a destructive pressure
   command on a production machine.
6. Select one unloaded tab, time from the click until `SSTabRestored` or the
   page is usable, and sample with `--phase restored --restore-ms N`. Repeat
   for the same set of tabs. Verify navigation and form state manually.
7. Repeat every scenario at least three times per build, alternating stock and
   project order. Report medians and spread. Do not divide total browser RAM
   by tab count: shared processes make that result misleading.

The script accepts only the requested tab counts 1, 5, 10, 20, and 50. For
example, a post-unload sample with 18 unloaded tabs is:

```sh
python3 project-docs/testing/memory-benchmark.py \
  --root-pid BROWSER_PID --tabs 20 --unloaded-tabs 18 \
  --phase after-unload --pressure high --output results.jsonl
```

`--pressure` is an annotation supplied by the operator, not a reading from the
browser. `--restore-ms` is likewise an externally measured restoration time.
Save raw `about:memory` reports beside the JSONL file and capture the selected
process rows from about:processes. Linux PSS and RSS do not attribute all shared
memory cleanly to individual tabs; use about:processes estimates and profiler
data as complementary views, not exact per-tab accounting.

## Report table

For each build and tab count, report idle startup, loaded, before-unload,
after-unload, and restored phases. Include median total PSS, per-process RSS
and PSS, `MemAvailable`, CPU percent, loaded/unloaded tab counts, restoration
time, and the raw report paths. Keep sites and conditions in the report.

Use Firefox Profiler for CPU or memory attribution when a difference appears;
record the profile URL or file with the run. This harness does not automate
website loading or Firefox tab actions. The operator performs those steps so
both builds use identical pages and lifecycle actions.
