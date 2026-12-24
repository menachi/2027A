"""
Show one saved DeepEval run in detail in the terminal (`npm run eval:view:cli`).

For each test case: the generated output and its input (reviews, shortened; or the search request), and every
metric's score, threshold and the judge's reason. Reads evals/results/test_run_*.json.

(`deepeval inspect` can't be used: it only opens runs recorded with DeepEval tracing, and these
tests score the API's output with assert_test, without traces.)

Usage:
  python evals/view_run.py                  # the newest run
  python evals/view_run.py 2                # the run before it (1 = newest)
  python evals/view_run.py path/to/test_run_X.json
  python evals/view_run.py --list           # list saved runs
  python evals/view_run.py --case injection # only cases whose name contains "injection"
  python evals/view_run.py --failed         # only failed metrics
  python evals/view_run.py --full           # don't shorten the reviews
"""

import argparse
import json
import sys
import textwrap
from pathlib import Path

RESULTS_DIR = Path(__file__).resolve().parent / "results"
WIDTH = 100


def wrap(text, indent="    "):
    lines = []
    for paragraph in str(text).splitlines() or [""]:
        lines.extend(textwrap.wrap(paragraph, WIDTH, initial_indent=indent, subsequent_indent=indent) or [indent])
    return "\n".join(lines)


def run_summary(data):
    return f"{data.get('testPassed', 0)} passed, {data.get('testFailed', 0)} failed, {data.get('runDuration', 0) / 60:.1f} min"


def pick_run(arg, paths):
    if arg is None:
        return paths[-1]
    if arg.isdigit():
        n = int(arg)
        if not 1 <= n <= len(paths):
            sys.exit(f"There are {len(paths)} saved runs; pick 1 (newest) to {len(paths)}.")
        return paths[-n]
    path = Path(arg)
    if not path.is_file():
        sys.exit(f"No such file: {path}")
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("run", nargs="?", help="1 = newest (default), 2 = the one before, ... or a file path")
    parser.add_argument("--list", action="store_true", help="list saved runs")
    parser.add_argument("--case", default="", help="only test cases whose name contains this text")
    parser.add_argument("--failed", action="store_true", help="only show failed metrics (and their cases)")
    parser.add_argument("--full", action="store_true", help="show the full review input")
    parser.add_argument("--dir", type=Path, default=RESULTS_DIR, help="results folder (default evals/results)")
    args = parser.parse_args()

    paths = sorted(args.dir.glob("test_run_*.json"))
    if not paths:
        print(f"No saved runs in {args.dir}. Run `npm run eval` first.")
        return

    if args.list:
        for n, path in enumerate(reversed(paths), start=1):
            try:
                summary = run_summary(json.loads(path.read_text()))
            except (OSError, json.JSONDecodeError) as err:
                summary = f"unreadable: {err}"
            print(f"{n:>3}  {path.name}  {summary}")
        return

    path = pick_run(args.run, paths)
    data = json.loads(path.read_text())
    print(f"{path.name}  ({run_summary(data)})")

    for case in data.get("testCases", []):
        if args.case.lower() not in case.get("name", "").lower():
            continue
        metrics = case.get("metricsData", [])
        if args.failed:
            metrics = [m for m in metrics if not m.get("success")]
            if not metrics:
                continue

        print("\n" + "=" * WIDTH)
        print(f"{'PASS' if case.get('success') else 'FAIL'}  {case.get('name')}  ({case.get('runDuration', 0):.0f} s)")
        print("=" * WIDTH)
        if str(case.get("name", "")).startswith("search/"):
            print("Request:")
            print(wrap(str(case.get("input", ""))))
            print("Output from the API:")
            print(wrap(case.get("actualOutput", "")))
            cited = case.get("retrievalContext") or []
            candidates = case.get("context") or []
            if cited or candidates:
                print(f"Judge context: {len(cited)} cited movie(s), {len(candidates)} candidate(s)")
                for text in candidates if args.full else []:
                    print(wrap(text))
        else:
            print("Summary (actual output):")
            print(wrap(case.get("actualOutput", "")))
            reviews = str(case.get("input", "")).splitlines()
            print(f"Reviews given to the model ({len(reviews)}):")
            shown = reviews if args.full else reviews[:6]
            for line in shown:
                print(wrap(line if args.full or len(line) <= 160 else line[:157] + "..."))
            if len(shown) < len(reviews):
                print(f"    ... {len(reviews) - len(shown)} more (use --full)")

        print("Metrics:")
        for m in metrics:
            if m.get("error"):
                status, score = "ERR ", "error"
            else:
                status = "ok  " if m.get("success") else "FAIL"
                score = f"{m.get('score', 0):.2f}"
            print(f"  {status} {m.get('name')}: {score} (threshold {m.get('threshold')})")
            detail = m.get("error") or m.get("reason")
            if detail:
                print(wrap(detail, indent="       "))


if __name__ == "__main__":
    main()
