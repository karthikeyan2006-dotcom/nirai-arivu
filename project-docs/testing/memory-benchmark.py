#!/usr/bin/env python3
"""Sample Linux memory and CPU for a Firefox process tree."""

import argparse
import json
import os
from pathlib import Path
import time


def process_tree(root_pid):
    parents = {}
    for entry in Path("/proc").iterdir():
        if not entry.name.isdigit():
            continue
        try:
            fields = (entry / "stat").read_text().rsplit(")", 1)[1].split()
            parents[int(entry.name)] = int(fields[1])
        except (FileNotFoundError, PermissionError, ValueError, IndexError):
            continue

    result = {root_pid}
    while True:
        children = {pid for pid, parent in parents.items() if parent in result}
        updated = result | children
        if updated == result:
            return sorted(result)
        result = updated


def read_process(pid, clock_ticks):
    proc = Path("/proc") / str(pid)
    try:
        stat = (proc / "stat").read_text().rsplit(")", 1)[1].split()
        status = (proc / "status").read_text()
        rollup = (proc / "smaps_rollup").read_text()
    except (FileNotFoundError, PermissionError, ProcessLookupError, IndexError):
        return None

    values = {}
    for line in status.splitlines():
        if line.startswith(("Name:", "VmRSS:")):
            key, value, *_ = line.split()
            values[key[:-1].lower()] = value

    memory = {}
    for line in rollup.splitlines():
        if line.startswith(("Rss:", "Pss:")):
            key, value, *_ = line.split()
            memory[key[:-1].lower()] = int(value)

    return {
        "pid": pid,
        "name": values.get("name", "?"),
        "rss_kib": int(values["vmrss"]) if "vmrss" in values else None,
        "pss_kib": memory.get("pss"),
        "cpu_ticks": int(stat[11]) + int(stat[12]),
        "clock_ticks": clock_ticks,
    }


def available_memory_kib():
    for line in Path("/proc/meminfo").read_text().splitlines():
        if line.startswith("MemAvailable:"):
            return int(line.split()[1])
    return None


def snapshot(root_pid):
    ticks = os.sysconf("SC_CLK_TCK")
    processes = [
        info
        for pid in process_tree(root_pid)
        if (info := read_process(pid, ticks)) is not None
    ]
    return {"time": time.monotonic(), "available_kib": available_memory_kib(), "processes": processes}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root-pid", type=int, required=True)
    parser.add_argument("--tabs", type=int, choices=(1, 5, 10, 20, 50), required=True)
    parser.add_argument("--unloaded-tabs", type=int, default=0)
    parser.add_argument(
        "--phase",
        choices=("startup", "loaded", "before-unload", "after-unload", "restored"),
        required=True,
    )
    parser.add_argument("--pressure", choices=("normal", "moderate", "high", "critical", "unknown"), default="unknown")
    parser.add_argument("--restore-ms", type=float)
    parser.add_argument("--interval", type=float, default=1.0)
    parser.add_argument("--note", default="")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()

    first = snapshot(args.root_pid)
    time.sleep(max(0.0, args.interval))
    second = snapshot(args.root_pid)
    before = {process["pid"]: process for process in first["processes"]}
    elapsed = second["time"] - first["time"]
    total_cpu = 0.0
    per_process = []
    for process in second["processes"]:
        previous = before.get(process["pid"])
        cpu = None
        if previous and elapsed > 0:
            cpu = (process["cpu_ticks"] - previous["cpu_ticks"]) / process["clock_ticks"] / elapsed * 100
            total_cpu += cpu
        per_process.append({key: value for key, value in process.items() if key not in ("cpu_ticks", "clock_ticks")} | {"cpu_percent": cpu})

    record = {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "root_pid": args.root_pid,
        "tabs": args.tabs,
        "unloaded_tabs": args.unloaded_tabs,
        "phase": args.phase,
        "pressure": args.pressure,
        "browser_pss_kib": sum(p["pss_kib"] or 0 for p in second["processes"]),
        "browser_rss_kib": sum(p["rss_kib"] or 0 for p in second["processes"]),
        "available_memory_before_kib": first["available_kib"],
        "available_memory_after_kib": second["available_kib"],
        "cpu_percent_total": total_cpu,
        "restore_ms": args.restore_ms,
        "processes": per_process,
        "note": args.note,
    }
    line = json.dumps(record, sort_keys=True)
    if args.output:
        with args.output.open("a", encoding="utf-8") as output:
            output.write(line + "\n")
    print(line)


if __name__ == "__main__":
    main()
