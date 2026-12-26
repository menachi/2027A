"""
Compare saved DeepEval runs side by side (`npm run eval:compare`).

Every `npm run eval` saves evals/results/test_run_<YYYYMMDD_HHMMSS>.json. This prints one
column per run (oldest -> newest) and one row per test case + metric, so a score that drops
after a prompt or model change stands out.

Usage:
  python evals/compare_runs.py            # the last 5 runs
  python evals/compare_runs.py --last 10  # the last 10 runs
  python evals/compare_runs.py --all      # every saved run
  python evals/compare_runs.py --case injection   # only test cases whose name contains "injection"

Cells: the score, with "x" after it when the metric failed its threshold, "ERR" when the
metric errored, and "-" when the test case wasn't in that run. Tests that fail on a plain
assertion before the judge runs (e.g. a wrong sentiment) never reach DeepEval, so they are
not in these files: check the pytest output for those.

Below the table, "Search comparison" averages each search metric per search (rag / text / hybrid,
from the test name, see test_movie_search.py) for every run: the Retrieval rank average is the MRR.
"Tonight comparison" (workflow / react / plan, test_tonight_agent.py) and "Movie night comparison"
(single / sequential / supervisor-code / supervisor-llm, test_movie_night.py) do the same, with
pass@k (a request where at least one of its runs passed everything) and pass^k (all its runs did).
"""

import argparse
import json
import sys
from pathlib import Path

RESULTS_DIR = Path(__file__).resolve().parent / "results"


def load_runs(paths):
    runs = []
    for path in paths:
        try:
            data = json.loads(path.read_text())
        except (OSError, json.JSONDecodeError) as err:
            print(f"skipping {path.name}: {err}", file=sys.stderr)
            continue
        stamp = path.stem.removeprefix("test_run_")  # YYYYMMDD_HHMMSS
        label = f"{stamp[4:6]}-{stamp[6:8]} {stamp[9:11]}:{stamp[11:13]}" if len(stamp) >= 13 else stamp
        runs.append((label, data))
    return runs


def cell(metric):
    if metric.get("error"):
        return "ERR"
    score = metric.get("score")
    if score is None:
        return "?"
    return f"{score:.2f}" + ("" if metric.get("success") else " x")


def search_mode(name: str):
    """rag / text / hybrid for a search test name, None for any other test."""
    parts = name.split("/")
    if parts[0] != "search":
        return None
    return parts[1] if parts[1] in ("text", "hybrid") else "rag"


def search_averages(runs, case_filter=""):
    """{(metric, mode): {run_index: "avg (n)"}} over the search cases of each run."""
    sums = {}
    for i, (_, data) in enumerate(runs):
        for case in data.get("testCases", []):
            name = case.get("name", "?")
            mode = search_mode(name)
            if mode is None or case_filter.lower() not in name.lower():
                continue
            for metric in case.get("metricsData", []):
                if metric.get("score") is not None:
                    sums.setdefault((metric.get("name", "?"), mode), {}).setdefault(i, []).append(metric["score"])
    order = {"rag": 0, "text": 1, "hybrid": 2}
    return {key: {i: f"{sum(v) / len(v):.2f} ({len(v)})" for i, v in cells.items()}
            for key, cells in sorted(sums.items(), key=lambda kv: (kv[0][0], order[kv[0][1]]))}


# The implementations of each agent task, by the first part of the test names.
IMPLEMENTATIONS = {
    "tonight": ("workflow", "react", "plan"),
    "night": ("single", "sequential", "supervisor-code", "supervisor-llm"),
}


def agent_averages(runs, task, case_filter=""):
    """[(row name, {run_index: text})] for the cases of one agent task, <task>/<strategy>/<case>/run<n>."""
    strategies = IMPLEMENTATIONS[task]
    scores, requests = {}, {}
    for i, (_, data) in enumerate(runs):
        for case in data.get("testCases", []):
            parts = case.get("name", "?").split("/")
            if parts[0] != task or case_filter.lower() not in case["name"].lower():
                continue
            strategy, request, attempt = parts[1:4]
            for metric in case.get("metricsData", []):
                if metric.get("score") is not None:
                    scores.setdefault((metric.get("name", "?"), strategy), {}).setdefault(i, []).append(metric["score"])
            if attempt.startswith("run"):
                requests.setdefault(strategy, {}).setdefault(i, {}).setdefault(request, []).append(bool(case.get("success")))
    rows = []
    for name, reach in (("pass@k", any), ("pass^k", all)):
        for strategy in strategies:
            cells = {i: f"{sum(reach(v) for v in by.values())}/{len(by)}" for i, by in requests.get(strategy, {}).items()}
            if cells:
                rows.append((f"{strategy:<15}  {name}", cells))
    for (metric, strategy), cells in sorted(scores.items(), key=lambda kv: (kv[0][0], strategies.index(kv[0][1]))):
        rows.append((f"{strategy:<15}  {metric}", {i: f"{sum(v) / len(v):.2f} ({len(v)})" for i, v in cells.items()}))
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--last", type=int, default=5, help="number of most recent runs to show (default 5)")
    parser.add_argument("--all", action="store_true", help="show every saved run")
    parser.add_argument("--case", default="", help="only test cases whose name contains this text")
    parser.add_argument("--dir", type=Path, default=RESULTS_DIR, help="results folder (default evals/results)")
    args = parser.parse_args()

    paths = sorted(args.dir.glob("test_run_*.json"))  # timestamped names sort chronologically
    if not paths:
        print(f"No saved runs in {args.dir}. Run `npm run eval` first.")
        return
    if not args.all:
        paths = paths[-args.last:]
    runs = load_runs(paths)

    # rows[(case, metric)][run_index] = cell text; keep first-seen order of cases and metrics.
    rows = {}
    for i, (_, data) in enumerate(runs):
        for case in data.get("testCases", []):
            name = case.get("name", "?")
            if args.case.lower() not in name.lower():
                continue
            for metric in case.get("metricsData", []):
                rows.setdefault((name, metric.get("name", "?")), {})[i] = cell(metric)

    labels = [label for label, _ in runs]
    key_width = max([len(f"{c}  {m}") for c, m in rows] + [len("test case  metric")])
    col_width = max([len(l) for l in labels] + [10])

    def line(first, cols):
        return first.ljust(key_width) + " | " + " | ".join(c.rjust(col_width) for c in cols)

    print(line("run", labels))
    print("-" * len(line("", labels)))
    previous_case = None
    for (case, metric), cells in rows.items():
        if previous_case is not None and case != previous_case:
            print()
        previous_case = case
        print(line(f"{case}  {metric}", [cells.get(i, "-") for i in range(len(runs))]))

    averages = search_averages(runs, args.case)
    if averages:
        print("-" * len(line("", labels)))
        print("Search comparison: average score (cases) per search; the Retrieval rank average is the MRR")
        for (metric, mode), cells in averages.items():
            print(line(f"{mode:<6}  {metric}", [cells.get(i, "-") for i in range(len(runs))]))

    for task, title in (("tonight", "Tonight"), ("night", "Movie night")):
        rows = agent_averages(runs, task, args.case)
        if rows:
            print("-" * len(line("", labels)))
            print(f"{title} comparison: requests passed per implementation (once / every time), then average score (cases)")
            for name, cells in rows:
                print(line(name, [cells.get(i, "-") for i in range(len(runs))]))

    print("-" * len(line("", labels)))
    print(line("cases passed / failed", [f"{d.get('testPassed', 0)}/{d.get('testFailed', 0)}" for _, d in runs]))
    print(line("duration (min)", [f"{d.get('runDuration', 0) / 60:.1f}" for _, d in runs]))
    print(f"\n{len(runs)} run(s) from {args.dir}. Web page of all runs: npm run eval:view")


if __name__ == "__main__":
    main()
