# Memory management

## Beta 1 design

This build uses Firefox's existing available-memory watcher and `TabUnloader`.
The Linux watcher polls `/proc/meminfo` and, when available, Linux memory PSI
(`/proc/pressure/memory`). It polls every five seconds when memory is healthy
and every second during pressure. Its thresholds are Firefox preferences; this
project does not add fixed RAM-size thresholds. When the watcher reports low
memory, the tab unloader chooses one eligible tab and reports completion back
to the watcher. The watcher can then keep polling and request another unload
while pressure continues. Firefox also sends its internal memory-pressure
notification so caches and other subsystems can reclaim memory.

Linux unloading is enabled by `browser.tabs.unloadOnLowMemory`. The existing
project preference sets `browser.tabs.min_inactive_duration_before_unload` to
180000 ms. This is only an eligibility delay used when the unloader is invoked;
it does not periodically unload tabs in normal conditions. Tabs are ranked by
last access and Firefox's existing process and memory estimates when enough
candidate tabs are present.

Firefox's discard path flushes tab state to SessionStore before unloading,
retains the tab's session data, and reconstructs the browser when the tab is
selected. The active tab, tabs with `beforeunload` protection, tabs with open
dialogs, private tabs, tabs using Picture-in-Picture, audible media, and tabs
with active WebRTC streams are protected by existing lifecycle checks. The
tabbrowser also exposes an `undiscardable` marker for callers that know a tab
must remain loaded. No new discard path is introduced here.

## Resource policy and scope

Normal operation does not cause the watcher to unload tabs. Under Linux low
memory detection, Firefox uses its existing one-tab-at-a-time unload and
pressure notification flow. This project does not add separate moderate, high,
or critical thresholds because the existing watcher API reports a low-memory
condition rather than a portable four-level state. Linux PSI is sampled for
diagnostics and OOM analysis; project code does not reinterpret it.

No new background JavaScript suspension, worker shutdown, media suspension,
cache purge, or per-tab memory manager is added. Browser lifecycle scheduling,
media, service workers, caches, and process isolation remain under Firefox's
existing policies. Project preferences disable selected speculative loading;
those settings need workload benchmarking for compatibility and CPU/network
tradeoffs.

The existing local configuration also sets content-process preferences to 4
and isolated web process preferences to 2. These are not changed by this work.
Fission and sandboxing are not disabled. A lower process count is not assumed
to be a memory improvement because sharing and isolation costs depend on the
site mix.

## Known limits

Tab unloadability cannot prove that every in-page edit has been persisted by
the site. Firefox's discard path flushes SessionStore state and respects
`beforeunload`, but web applications may keep unsaved data only in page memory.
Downloads are generally owned by Firefox's download subsystem after handoff;
the current unloader does not enumerate downloads by originating tab. Callers
can mark a tab `undiscardable`, but this project does not add a speculative
mapping between downloads and tabs. This remains an integration limitation.

No memory status UI is included for Beta 1. `about:memory` and
`about:processes` remain the diagnostic interfaces. No claim of lower RAM use
is made until the benchmark in `testing/memory-benchmark.md` has been run on
both builds.
