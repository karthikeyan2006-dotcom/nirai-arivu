# Memory optimisation decisions

## Beta 1

### Use Firefox's existing tab unloader

Firefox already provides Linux low-memory detection, tab prioritization,
process/memory-aware ranking, SessionStore flushing, safe browser discard, and
restore-on-selection. Keep this architecture rather than adding a competing
tab lifecycle manager. The project config already enables unloading on Linux
and uses a 180-second inactivity eligibility period. This audit did not add a
second pressure policy or alter Firefox's discard safety checks.

### Keep current process and cache settings pending evidence

The existing project diff sets process counts, a disk cache capacity, a
JavaScript heap high-water preference, and speculative loading preferences.
Those settings are user-owned and were preserved. No process allocation change
was made. The disk cache capacity is not a direct memory-cache size, and
changing cache policy without workload data could increase network or CPU
costs. Benchmark these settings before changing them.

### Defer new download guards and memory UI

Firefox's unloader supports the `undiscardable` tab marker, but this checkout
does not establish a reliable tab-to-active-download mapping in the unload
path. Avoid adding an unverified download guard. The small status interface
would need a pressure-state and last-reclamation data source plus UI plumbing;
defer it rather than expanding Beta 1 architecture.

## Validation status

The existing `browser_TabUnloader.js` test covers low-memory unload ordering,
private-tab protection, audio, WebRTC, and restoration through tab selection.
The test was attempted twice, including with the standard content-blocking
category, but both runs stopped when the managed uBlock extension from the
existing distribution policy tried to fetch its `pgl.yoyo.org` filter list.
The mochitest network guard rejected that external request before assertions
ran. The benchmark script passed Python compilation, help output, and a local
`/proc` sampling smoke run. Linux process-count benchmarking and stock/project
memory measurements remain pending. Searchfox was unavailable during
investigation because DNS resolution failed; targeted local source inspection
was used instead.
