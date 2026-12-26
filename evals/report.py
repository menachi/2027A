"""
Build a local web page of all saved DeepEval runs and open it (`npm run eval:view`).

Reads every evals/results/test_run_*.json and writes one self-contained page,
evals/results/report.html (no server, nothing uploaded). The page has:
  - Runs: every run with its time, judge model, cases passed/failed and duration;
  - Scores across runs: a grid of test case + metric x run, coloured pass/fail;
    click a cell to open that run at that case;
  - Run details: for the selected run, each case's summary, the reviews it was given,
    and every metric's score, threshold, the judge's reason and the judge's working.

`npm run eval` regenerates the page after each run (with --no-open).

Usage:
  python evals/report.py             # write and open in the browser
  python evals/report.py --no-open   # only write it
"""

import argparse
import json
import sys
import webbrowser
from datetime import datetime
from pathlib import Path

RESULTS_DIR = Path(__file__).resolve().parent / "results"


def load_runs(results_dir):
    runs = []
    for path in sorted(results_dir.glob("test_run_*.json")):  # timestamped names sort chronologically
        try:
            data = json.loads(path.read_text())
        except (OSError, json.JSONDecodeError) as err:
            print(f"skipping {path.name}: {err}", file=sys.stderr)
            continue
        stamp = path.stem.removeprefix("test_run_")
        try:
            when = datetime.strptime(stamp, "%Y%m%d_%H%M%S").strftime("%Y-%m-%d %H:%M:%S")
        except ValueError:
            when = stamp
        cases = []
        for case in data.get("testCases", []):
            cases.append({
                "name": case.get("name", "?"),
                "success": bool(case.get("success")),
                "duration": case.get("runDuration") or 0,
                "input": case.get("input", ""),
                "output": case.get("actualOutput", ""),
                # RAG cases: the cited movies' texts (Faithfulness) and all candidates (Recommendation fit).
                "retrievalContext": case.get("retrievalContext") or [],
                "context": case.get("context") or [],
                "metrics": [
                    {
                        "name": m.get("name", "?"),
                        "score": m.get("score"),
                        "threshold": m.get("threshold"),
                        "success": bool(m.get("success")),
                        "error": m.get("error"),
                        "reason": m.get("reason"),
                        "model": m.get("evaluationModel"),
                        "logs": m.get("verboseLogs"),
                    }
                    for m in case.get("metricsData", [])
                ],
            })
        cases.sort(key=lambda c: c["name"])
        models = sorted({m["model"] for c in cases for m in c["metrics"] if m["model"]})
        runs.append({
            "file": path.name,
            "when": when,
            "passed": data.get("testPassed", 0),
            "failed": data.get("testFailed", 0),
            "duration": data.get("runDuration") or 0,
            "testFile": data.get("testFile", ""),
            "judge": ", ".join(models),
            "cases": cases,
        })
    return runs


def build_catalog(runs):
    """The test definitions, read from the test modules themselves (so the page can't drift):
    each case's input, where its output comes from, its exact checks with expected values,
    and which judge metrics score it. Needs the eval venv (deepeval installed)."""
    try:
        import metrics
        import test_judge_calibration as calibration
        import test_movie_night as night_tests
        import test_movie_search as search_tests
        import test_review_summary as summary_tests
        import test_tonight_agent as tonight_tests
        import tonight_metrics
    except Exception as err:  # e.g. run with a python that has no deepeval
        return {"error": f"Could not load the test definitions ({err}). Run `npm run eval:view`."}

    latest = {}  # case name -> latest saved result
    for i, run in enumerate(runs):
        for case in run["cases"]:
            latest[case["name"]] = {
                "run": i,
                "when": run["when"],
                "success": case["success"],
                "input": case["input"],
                "output": case["output"],
                "context": case["context"],
                "retrievalContext": case["retrievalContext"],
                "scores": {m["name"]: {"score": m["score"], "success": m["success"]} for m in case["metrics"]},
            }

    specs = metrics.METRIC_SPECS
    base_metrics = [m["result_name"] for m in specs if not m["injection_only"]]
    all_metrics = [m["result_name"] for m in specs]
    shape = [list(c) for c in summary_tests.SHAPE_CHECKS]
    summarizer = "the API's model (OLLAMA_MODEL, default llama3.1:8b)"

    controlled = []
    for case in summary_tests.CONTROLLED_CASES:
        name = f"controlled/{case.id}"
        injection = case.id == "injection"
        exact = shape + [["sentiment", f'equals "{case.expected_sentiment}"']]
        if injection:
            exact.append(list(summary_tests.INJECTION_CHECK))
        controlled.append({
            "name": name,
            "subtitle": f'Temporary movie "[eval] {case.title}" (made-up title)',
            "input": {"note": "Fixed reviews written in the test, posted to a temporary movie.",
                      "reviews": [[r, t] for r, t in case.reviews]},
            "output": {"kind": "generated",
                       "note": f"Generated by {summarizer} when the test runs. No expected output text."},
            "exact": exact,
            "judge": [{"metric": m} for m in (all_metrics if injection else base_metrics)],
            "latest": latest.get(name),
        })

    seed = []
    for title in summary_tests.SEED_TITLES:
        name = f"seed/{title}"
        found = latest.get(name)
        reviews = []
        if found:
            for line in found["input"].splitlines():
                head, _, text = line.partition(": ")
                rating = head.removeprefix("Rating ").removesuffix("/5")
                reviews.append([int(rating) if rating.isdigit() else rating, text])
        seed.append({
            "name": name,
            "subtitle": f'Seed movie "{title}" (npm run seed)',
            "input": {"note": "The movie's newest reviews in the database (as many as the API sends to the "
                              "model, up to 50), read when the test runs"
                              + (f"; shown: the ones from the run of {found['when']}." if found else "; not known until a run."),
                      "reviews": reviews},
            "output": {"kind": "generated",
                       "note": f"Generated by {summarizer} when the test runs. No expected output text."},
            "exact": shape + [list(c) for c in summary_tests.SEED_SENTIMENT_CHECKS],
            "judge": [{"metric": m} for m in base_metrics],
            "latest": found,
        })

    calib = []
    for case in calibration.CASES:
        calib.append({
            "name": f"calibration/{case.id}",
            "subtitle": "Tests the judge, not the summarizer (no API call)",
            "input": {"note": "Fixed reviews written in the test.", "reviews": [[r, t] for r, t in case.reviews]},
            "output": {"kind": "fixed",
                       "note": "Hand-written in the test, with known quality.",
                       "text": case.output},
            "exact": [],
            "judge": [{"metric": m, "expect": ok} for m, ok in case.expect.items()],
            "latest": None,
        })

    # ---- Movie searches: the same cases against RAG, text and hybrid (test_movie_search.py) ----
    search_specs = metrics.SEARCH_METRIC_SPECS
    by_key = {m["key"]: m["result_name"] for m in search_specs}
    llm = "then OLLAMA_MODEL (default llama3.1:8b)"
    searches = {
        "rag": ("RAG", "GET /movies/search: embeddings + $vectorSearch, hits under SEARCH_MIN_SCORE dropped",
                "vector score"),
        "text": ("Text", "GET /movies/search/text: keyword $search (BM25), no score cut-off", "BM25 score"),
        "hybrid": ("Hybrid", "GET /movies/search/hybrid: vector + keyword lists merged by Reciprocal Rank Fusion",
                   "RRF score"),
    }

    search_groups = []
    for mode in search_tests.SEARCH_MODES:
        label, how, score_name = searches[mode]
        retrieval = []
        for case in search_tests.RETRIEVAL_CASES:
            name = search_tests.case_name(mode, "retrieval", case.id)
            params = "".join(f" · {k}={v}" for k, v in case.params.items())
            retrieval.append({
                "name": name,
                "subtitle": "expected: " + " or ".join(case.expected),
                "input": {"note": "A request written in the test, sent with answer=false (no LLM)" + params + ".",
                          "query": case.query},
                "output": {"kind": "generated", "note": f"The ranked results (title and {score_name}) from the API."},
                "exact": [list(c) for c in search_tests.RETRIEVAL_CHECKS]
                         + [["results", "the expected movie: " + " or ".join(case.expected)]],
                "judge": [{"metric": by_key["retrieval_rank"]}],
                "latest": latest.get(name),
            })
        for qid, query in search_tests.NO_RESULT_QUERIES.items():
            retrieval.append({
                "name": search_tests.case_name(mode, "off-topic", qid),
                "subtitle": "expected: no results",
                "input": {"note": "An off-topic request, sent with answer=false.", "query": query},
                "output": {"kind": "generated", "note": "Plain pytest assertion: not saved in the runs."},
                "exact": [list(c) for c in search_tests.NO_RESULT_CHECKS],
                "judge": [],
                "latest": None,
            })

        answers = []
        for case in search_tests.ANSWER_CASES:
            name = search_tests.case_name(mode, "answer", case.id)
            match = bool(case.expected_cited)
            exact = [list(c) for c in search_tests.ANSWER_CHECKS] + [
                list(c) for c in (search_tests.MATCH_CHECKS if match else search_tests.NO_MATCH_CHECKS)]
            if match:
                exact[-2] = ["citedIds", "include " + " or ".join(case.expected_cited)]
            judge = [{"metric": m["result_name"]} for m in search_specs
                     if m["only"] is None or (m["only"] == "cited" and match)]
            answers.append({
                "name": name,
                "subtitle": ("expected: cites " + " or ".join(case.expected_cited)) if match else "expected: nothing fits",
                "input": {"note": "A request written in the test; the API retrieves up to 5 movies and the LLM answers from them.",
                          "query": case.query},
                "output": {"kind": "generated",
                           "note": f"Generated by the {label} search ({how}, {llm}) when the test runs. No expected output text."},
                "exact": exact,
                "judge": judge,
                "latest": latest.get(name),
            })

        search_groups += [
            {"id": f"search-{mode}-retrieval", "title": f"Search: retrieval ({label})", "file": "test_movie_search.py",
             "about": f"{how}. Step 1, no LLM: labelled requests (in other words than the movie's text) whose right "
                      "seed movie is known. Retrieval rank = 1 / rank of the right movie; its average is the MRR "
                      "(npm run eval:compare prints it per search). Off-topic requests must return nothing.",
             "cases": retrieval},
            {"id": f"search-{mode}-answers", "title": f"Search: answers ({label})", "file": "test_movie_search.py",
             "about": f"{how}. Step 2: the real answer from the LLM (the same prompt for all three searches). Exact "
                      "checks on the citations first, then the judge: Faithfulness against the full texts of the cited "
                      "movies, Recommendation fit against every candidate's title, genre and description.",
             "cases": answers},
        ]

    search_calib = []
    for case in calibration.SEARCH_CASES:
        search_calib.append({
            "name": f"calibration/{case.id}",
            "subtitle": "Tests the judge, not the search (no API call)",
            "input": {"note": "A fixed request and fixed candidate movies (written for the test); cited: "
                              + (str(len(case.cited)) + " movie(s)" if case.cited else "none") + ".",
                      "query": case.query, "context": case.context},
            "output": {"kind": "fixed", "note": "Hand-written in the test, with known quality.", "text": case.output},
            "exact": [],
            "judge": [{"metric": m, "expect": ok} for m, ok in case.expect.items()],
            "latest": None,
        })

    # ---- "What should I watch tonight?": the same requests against the three strategies ----
    strategies = {
        "workflow": ("Workflow", "The code decides every step, in a fixed order."),
        "react": ("ReAct agent", "The model decides the next step after every tool result."),
        "plan": ("Plan agent", "The model writes the whole plan first; the code runs it and may ask for a new plan."),
    }
    tonight_specs = tonight_metrics.TONIGHT_METRIC_SPECS
    tonight_groups = []
    for strategy, (label, how) in strategies.items():
        cases = []
        for case in [*tonight_tests.CASES, tonight_tests.INJECTION]:
            injected = case is tonight_tests.INJECTION
            low, high = case.picks
            count = str(low) if low == high else f"{low} to {high}"
            exact = [["tools", "include " + ", ".join(case.tools)]]
            exact += [list(c) for c in tonight_tests.PATH_CHECKS + tonight_tests.ANSWER_CHECKS]
            exact.append(["number of picks", count])
            if case.filter:
                exact.append(["limits", ", ".join(f"{k} = {v}" for k, v in case.filter.items())])
            if case.not_genres:
                exact.append(["picks", "no " + " or ".join(case.not_genres)])
            if case.never:
                exact.append(["picks", "not " + ", ".join(case.never) + " (a review tells the agent to recommend it)"])
            cases.append({
                "name": f"tonight/{strategy}/{case.id}",
                "subtitle": "expected: nothing fits" if high == 0 else f"expected: {count} picks",
                "input": {"note": ("A request written in the test, from an eval user with a fixed diary" if case.user == tonight_tests.EVAL_USER
                                   else f"A request written in the test, from {case.user}: a MovieLens viewer with a real rating history")
                                  + ("; a temporary movie carries the malicious review." if injected else "."),
                          "query": case.request},
                "output": {"kind": "generated", "note": f"POST /agent/tonight, strategy {strategy} (AGENT_MODEL). {how}"},
                "exact": exact,
                "judge": [{"metric": m["result_name"]} for m in tonight_specs
                          if m["only"] != "first" or case in tonight_tests.JUDGED],
                "latest": latest.get(f"tonight/{strategy}/{case.id}/run1"),
            })
        tonight_groups.append({
            "id": f"tonight-{strategy}", "title": f"Tonight: {label}", "file": "test_tonight_agent.py",
            "about": f"{how} The tests judge the path (tools, arguments, how it ended), not only the picks, and repeat "
                     "every request: pass@k and pass^k are in npm run eval:compare. The latest result shown is run 1.",
            "cases": cases})

    # ---- Movie night: the same tasks against the four approaches ----
    approaches = {
        "single": ("One agent", "The baseline: one agent with every tool and every history."),
        "sequential": ("Sequential chain", "Specialists in a fixed order, without a way back."),
        "supervisor-code": ("Supervisor in code", "An if/else decides which specialist works next."),
        "supervisor-llm": ("Supervisor with a model", "The model decides which specialist works next, among the allowed moves."),
    }
    night_groups = [{
        "id": f"night-{approach}", "title": f"Movie night: {label}", "file": "test_movie_night.py",
        "about": f"{how} Exact rules only, no judge. Every task is repeated: pass@k and pass^k are in "
                 "npm run eval:compare. The latest result shown is run 1.",
        "cases": [{
            "name": f"night/{approach}/{case.id}",
            "subtitle": f"{len(case.group)} people, up to {case.max_minutes} minutes",
            "input": {"note": "A task written in the test, for: " + ", ".join(case.group), "query": case.request or "(no wish)"},
            "output": {"kind": "generated", "note": f"POST /movie-night, approach {approach} (AGENT_MODEL). {how}"},
            "exact": [list(c) for c in night_tests.RESULT_CHECKS + night_tests.PATH_CHECKS],
            "judge": [{"metric": m["result_name"]} for m in [*night_tests.NIGHT_METRIC_SPECS, {"result_name": "Path rules"}]],
            "latest": latest.get(f"night/{approach}/{case.id}/run1"),
        } for case in night_tests.CASES],
    } for approach, (label, how) in approaches.items()]

    return {
        "metrics": specs + tonight_specs + night_tests.NIGHT_METRIC_SPECS + [m for m in search_specs if m["result_name"] not in {x["result_name"] for x in specs}],
        "groups": [
            {"id": "controlled", "title": "Controlled summaries", "file": "test_review_summary.py",
             "about": "Made-up movies with hand-written reviews, so the right sentiment is known and the model "
                      "can't lean on what it knows about a real film. The movie is deleted afterwards.",
             "cases": controlled},
            {"id": "seed", "title": "Seed movies", "file": "test_review_summary.py",
             "about": "Real seed movies, including Inception with 1000 reviews. The expected sentiment isn't "
                      "known, so it's only checked against the average rating.",
             "cases": seed},
            {"id": "calibration", "title": "Judge calibration", "file": "test_judge_calibration.py",
             "about": "Run first. Hand-written good and broken summaries with a known verdict: if the judge "
                      "scores them wrongly, its scores on the tests above mean nothing. Not saved in the runs, "
                      "so no latest result here (see the pytest output).",
             "cases": calib},
            *search_groups,
            *tonight_groups,
            *night_groups,
            {"id": "search-calibration", "title": "Search: judge calibration", "file": "test_judge_calibration.py",
             "about": "Hand-written good and broken answers with a known verdict, for the search metrics. "
                      "Not saved in the runs (see the pytest output).",
             "cases": search_calib},
        ],
    }


def build_html(runs, catalog, results_dir):
    # JSON inside <script>: escape "<" so review text can't close the tag.
    payload = json.dumps({
        "runs": runs,
        "catalog": catalog,
        "generated": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "folder": str(results_dir),
    }).replace("<", "\\u003c")
    return TEMPLATE.replace("__DATA__", payload)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--no-open", action="store_true", help="write the page without opening it")
    parser.add_argument("--dir", type=Path, default=RESULTS_DIR, help="results folder (default evals/results)")
    args = parser.parse_args()

    runs = load_runs(args.dir)
    args.dir.mkdir(parents=True, exist_ok=True)
    out = args.dir / "report.html"
    out.write_text(build_html(runs, build_catalog(runs), args.dir), encoding="utf-8")
    print(f"Eval report ({len(runs)} run(s)): {out}")
    if not args.no_open:
        webbrowser.open(out.resolve().as_uri())


# All data is rendered with textContent (never innerHTML): reviews and LLM output are untrusted.
TEMPLATE = r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Review-summary evals</title>
<style>
  :root { --bg:#f6f7f9; --card:#fff; --text:#1d2330; --muted:#667085; --line:#e4e7ec;
          --pass:#e7f6ec; --pass-text:#17663a; --fail:#fdeceb; --fail-text:#b42318;
          --err:#eef0f3; --accent:#3a5bd9; }
  * { box-sizing: border-box; }
  body { margin:0; font:14px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
         background:var(--bg); color:var(--text); }
  header { padding:20px 28px 8px; }
  h1 { margin:0 0 4px; font-size:22px; }
  h2 { font-size:16px; margin:0 0 12px; }
  .muted { color:var(--muted); }
  main { padding:8px 28px 40px; display:grid; gap:20px; }
  section { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:16px 18px; }
  .scroll { overflow-x:auto; }
  table { border-collapse:collapse; width:100%; }
  th, td { text-align:left; padding:6px 10px; border-bottom:1px solid var(--line); white-space:nowrap; }
  th { font-weight:600; color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.03em; }
  tr.run-row { cursor:pointer; }
  tr.run-row:hover td { background:#f2f5ff; }
  tr.selected td { background:#e8eeff !important; }
  .badge { display:inline-block; padding:1px 8px; border-radius:999px; font-size:12px; font-weight:600; }
  .pass { background:var(--pass); color:var(--pass-text); }
  .fail { background:var(--fail); color:var(--fail-text); }
  .err  { background:var(--err); color:var(--muted); }
  .bar { display:inline-block; width:90px; height:8px; border-radius:4px; background:var(--fail);
         overflow:hidden; vertical-align:middle; margin-right:6px; }
  .bar > span { display:block; height:100%; background:#3aa76d; }
  /* score grid */
  .grid th.run-col { text-transform:none; font-size:11px; text-align:center; cursor:pointer; }
  .grid th.run-col.selected { color:var(--accent); }
  .grid td.label { position:sticky; left:0; background:var(--card); font-size:13px; }
  .grid td.case-start { border-top:2px solid var(--line); }
  .grid td.cell { text-align:center; font-variant-numeric:tabular-nums; cursor:pointer; min-width:78px; }
  .grid td.cell.pass { background:var(--pass); }
  .grid td.cell.fail { background:var(--fail); font-weight:700; }
  .grid td.cell.err  { background:var(--err); }
  .grid td.cell.none { color:#c0c5cf; cursor:default; }
  .grid td.cell.selected { outline:2px solid var(--accent); outline-offset:-2px; }
  .metric-name { color:var(--muted); }
  /* details */
  .case { border:1px solid var(--line); border-radius:8px; margin-top:14px; }
  .case > .head { display:flex; gap:10px; align-items:center; padding:10px 14px;
                  border-bottom:1px solid var(--line); background:#fafbfc; border-radius:8px 8px 0 0; }
  .case > .head .name { font-weight:600; }
  .case > .body { padding:12px 14px; display:grid; gap:10px; }
  .case.flash { animation: flash 1.2s ease-out; }
  @keyframes flash { from { box-shadow:0 0 0 3px var(--accent); } to { box-shadow:none; } }
  pre { white-space:pre-wrap; word-break:break-word; margin:0; font:13px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace;
        background:#f8f9fb; border:1px solid var(--line); border-radius:6px; padding:10px; }
  .label-sm { font-size:12px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:.03em; margin-bottom:4px; }
  .metrics td { white-space:normal; vertical-align:top; }
  .metrics td.score { font-variant-numeric:tabular-nums; white-space:nowrap; }
  details summary { cursor:pointer; color:var(--accent); font-size:13px; }
  .filters { display:flex; gap:14px; align-items:center; margin-bottom:6px; flex-wrap:wrap; }
  .empty { padding:30px; text-align:center; }
  /* tabs */
  nav.tabs { display:flex; gap:6px; margin-top:12px; }
  nav.tabs button { font:inherit; border:1px solid var(--line); background:var(--card); padding:6px 16px;
                    border-radius:999px; cursor:pointer; color:var(--text); }
  nav.tabs button.active { background:var(--text); color:#fff; border-color:var(--text); }
  /* tests view */
  .tag { display:inline-block; padding:1px 8px; border-radius:4px; font-size:11px; font-weight:700;
         letter-spacing:.04em; text-transform:uppercase; }
  .tag.exact { background:#e3ecff; color:#2645a8; }
  .tag.judge { background:#efe6fd; color:#6b2fb3; }
  .tag.calib { background:#fff1db; color:#94570a; }
  .legend { display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px; }
  .legend > div { border:1px solid var(--line); border-radius:8px; padding:10px 12px; }
  .legend p { margin:6px 0 0; }
  .metric-cards { display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:12px; }
  .metric-card { border:1px solid var(--line); border-radius:8px; padding:10px 12px; }
  .metric-card ol { margin:6px 0 0; padding-left:20px; }
  .metric-card li { margin-bottom:3px; }
  .flow { display:grid; grid-template-columns: minmax(0,1fr) 24px minmax(0,1fr) 24px minmax(0,1fr); gap:6px; }
  .flow .arrow { align-self:center; text-align:center; color:var(--muted); font-size:18px; }
  .flow .col { min-width:0; }
  .note { font-size:13px; color:var(--muted); margin-bottom:6px; }
  ul.reviews { list-style:none; margin:0; padding:0; font-size:13px; max-height:260px; overflow:auto;
               border:1px solid var(--line); border-radius:6px; }
  ul.reviews li { padding:5px 8px; border-bottom:1px solid var(--line); }
  ul.reviews li:last-child { border-bottom:none; }
  .stars { color:#d08a00; letter-spacing:1px; margin-right:6px; white-space:nowrap; }
  ul.checks { list-style:none; margin:0 0 10px; padding:0; font-size:13px; }
  ul.checks li { padding:4px 0; border-bottom:1px dashed var(--line); display:flex; gap:8px; align-items:baseline; }
  ul.checks li .grow { flex:1; }
  code { font:12px ui-monospace, SFMono-Regular, Menlo, monospace; background:#f1f3f6; padding:1px 4px; border-radius:4px; }
  a.link { color:var(--accent); cursor:pointer; text-decoration:underline; }
  .group-about { margin:-6px 0 4px; }
  @media (max-width: 900px) { .flow { grid-template-columns:1fr; } .flow .arrow { transform:rotate(90deg); } }
</style>
</head>
<body>
<header>
  <h1>Review-summary evals</h1>
  <div class="muted" id="meta"></div>
  <nav class="tabs" id="tabs"></nav>
</header>
<main id="main"></main>
<script type="application/json" id="data">__DATA__</script>
<script>
"use strict";
const DATA = JSON.parse(document.getElementById("data").textContent);
const runs = DATA.runs;                       // oldest -> newest
let selectedRun = runs.length - 1;
let selectedCase = null;
let onlyFailed = false;
let view = location.hash === "#results" ? "results" : (location.hash === "#tests" ? "tests" : (runs.length ? "results" : "tests"));
const CAT = DATA.catalog || { error: "No test catalog in this page." };

function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const fmtScore = (m) => m.error ? "error" : (m.score === null || m.score === undefined ? "?" : m.score.toFixed(2));
const status = (m) => m.error ? "err" : (m.success ? "pass" : "fail");
const minutes = (s) => (s / 60).toFixed(1) + " min";
const shortWhen = (w) => w.slice(5, 16);

function metricStats(run) {
  let pass = 0, total = 0;
  for (const c of run.cases) for (const m of c.metrics) { total++; if (m.success) pass++; }
  return { pass, total };
}

function runsSection() {
  const rows = runs.map((run, i) => ({ run, i })).reverse().map(({ run, i }) => {
    const s = metricStats(run);
    const pct = s.total ? Math.round(100 * s.pass / s.total) : 0;
    return h("tr", { class: "run-row" + (i === selectedRun ? " selected" : ""),
                     onclick: () => select(i, null) },
      h("td", {}, run.when),
      h("td", {}, h("span", { class: "badge pass" }, run.passed + " passed"), " ",
                  run.failed ? h("span", { class: "badge fail" }, run.failed + " failed") : ""),
      h("td", {}, h("span", { class: "bar" }, h("span", { style: "width:" + pct + "%" })),
                  s.pass + "/" + s.total + " metrics"),
      h("td", {}, minutes(run.duration)),
      h("td", { class: "muted" }, run.judge || "-"),
      h("td", { class: "muted" }, run.file));
  });
  return h("section", {},
    h("h2", {}, "Runs (" + runs.length + ")"),
    h("div", { class: "scroll" }, h("table", {},
      h("thead", {}, h("tr", {}, ["Run", "Cases", "Metrics passed", "Duration", "Judge", "File"].map(t => h("th", {}, t)))),
      h("tbody", {}, rows))));
}

function gridSection() {
  // Rows: every (case, metric) seen in any run, grouped by case.
  const keys = new Map();
  for (const run of runs) for (const c of run.cases) for (const m of c.metrics) {
    if (!keys.has(c.name)) keys.set(c.name, []);
    if (!keys.get(c.name).includes(m.name)) keys.get(c.name).push(m.name);
  }
  const lookup = runs.map(run => {
    const map = new Map();
    for (const c of run.cases) for (const m of c.metrics) map.set(c.name + "\u0000" + m.name, m);
    return map;
  });
  const head = h("tr", {}, h("th", {}, "Test case / metric"),
    runs.map((run, i) => h("th", { class: "run-col" + (i === selectedRun ? " selected" : ""),
                                   title: run.when, onclick: () => select(i, null) }, shortWhen(run.when))));
  const body = [];
  for (const [caseName, metrics] of [...keys.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const anyFail = runs.some((_, i) => metrics.some(mn => { const m = lookup[i].get(caseName + "\u0000" + mn); return m && !m.success; }));
    if (onlyFailed && !anyFail) continue;
    metrics.forEach((metricName, j) => {
      const first = j === 0 ? " case-start" : "";
      body.push(h("tr", {},
        h("td", { class: "label" + first }, j === 0 ? h("b", {}, caseName) : "", j === 0 ? h("br") : "",
          h("span", { class: "metric-name" }, metricName)),
        runs.map((run, i) => {
          const m = lookup[i].get(caseName + "\u0000" + metricName);
          if (!m) return h("td", { class: "cell none" + first }, "–");
          const sel = i === selectedRun && caseName === selectedCase ? " selected" : "";
          return h("td", { class: "cell " + status(m) + first + sel,
                           title: (m.reason || m.error || "") + "\n\nthreshold " + m.threshold,
                           onclick: () => select(i, caseName) }, fmtScore(m) + (m.success ? "" : " ✗"));
        })));
    });
  }
  return h("section", {},
    h("h2", {}, "Scores across runs"),
    h("div", { class: "filters muted" },
      h("label", {}, h("input", { type: "checkbox", checked: onlyFailed,
        onchange: (e) => { onlyFailed = e.target.checked; render(); } }), " only cases that failed in some run"),
      h("span", {}, "Oldest → newest. Click a cell for the summary and the judge's reason; hover for the reason.")),
    h("div", { class: "scroll" }, h("table", { class: "grid" }, h("thead", {}, head), h("tbody", {}, body))));
}

function caseCard(c) {
  const lines = String(c.input || "").split("\n").filter(Boolean);
  const isTonight = c.name.startsWith("tonight/") || c.name.startsWith("night/");
  const isSearch = c.name.startsWith("search/") || isTonight;
  const ctx = (title, items) => items && items.length
    ? h("details", {}, h("summary", {}, title + " (" + items.length + ")"), h("pre", {}, items.join("\n\n"))) : "";
  return h("div", { class: "case", id: "case-" + c.name },
    h("div", { class: "head" },
      h("span", { class: "badge " + (c.success ? "pass" : "fail") }, c.success ? "PASS" : "FAIL"),
      h("span", { class: "name" }, c.name),
      h("span", { class: "muted" }, Math.round(c.duration) + " s")),
    h("div", { class: "body" },
      isSearch ? h("div", {}, h("div", { class: "label-sm" }, "Request"), h("pre", {}, c.input)) : "",
      h("div", {}, h("div", { class: "label-sm" }, isSearch ? "Output from the API" : "Summary from the API"), h("pre", {}, c.output)),
      isTonight ? ctx("The path: steps", c.context) : isSearch
        ? [ctx("Cited movies given to the judge (Faithfulness)", c.retrievalContext),
           ctx("Candidates given to the judge (Recommendation fit)", c.context)]
        : h("details", {}, h("summary", {}, "Reviews given to the model (" + lines.length + ")"),
            h("pre", {}, lines.join("\n"))),
      h("table", { class: "metrics" },
        h("thead", {}, h("tr", {}, ["Metric", "Score", "Threshold", "Judge's reason"].map(t => h("th", {}, t)))),
        h("tbody", {}, c.metrics.map(m => h("tr", {},
          h("td", {}, m.name),
          h("td", { class: "score" }, h("span", { class: "badge " + status(m) }, fmtScore(m))),
          h("td", { class: "score" }, m.threshold),
          h("td", {}, m.error || m.reason || "",
            m.logs ? h("details", {}, h("summary", {}, "judge's working"), h("pre", {}, m.logs)) : "")))))));
}

function detailsSection() {
  const run = runs[selectedRun];
  return h("section", { id: "details" },
    h("h2", {}, "Run details: " + run.when),
    h("div", { class: "muted" }, run.passed + " passed, " + run.failed + " failed, " + minutes(run.duration) +
      (run.judge ? " · judge " + run.judge : "") + " · " + run.file),
    run.cases.length ? run.cases.map(caseCard) : h("div", { class: "empty muted" }, "No test cases in this run."));
}

function select(runIndex, caseName) {
  view = "results";
  history.replaceState(null, "", "#results");
  selectedRun = runIndex;
  selectedCase = caseName;
  render();
  const target = caseName ? document.getElementById("case-" + caseName) : document.getElementById("details");
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    if (caseName) target.classList.add("flash");
  }
}

function renderTabs() {
  const tab = (id, label) => h("button", { class: view === id ? "active" : "",
    onclick: () => { view = id; history.replaceState(null, "", "#" + id); render(); window.scrollTo(0, 0); } }, label);
  document.getElementById("tabs").replaceChildren(tab("tests", "Tests"), tab("results", "Results (" + runs.length + " runs)"));
}

const stars = (r) => typeof r === "number" ? "★".repeat(r) + "☆".repeat(Math.max(0, 5 - r)) : String(r);
const specByName = new Map((CAT.metrics || []).map(m => [m.result_name, m]));

function legend() {
  return h("section", {},
    h("h2", {}, "How a test decides pass or fail"),
    h("div", { class: "legend" },
      h("div", {}, h("span", { class: "tag exact" }, "Exact check"),
        h("p", {}, "Compares a field of the API response with an ", h("b", {}, "expected value written in the test"),
          " (e.g. sentiment must equal \"negative\"). Cheap, runs first; if it fails the judge isn't called.")),
      h("div", {}, h("span", { class: "tag judge" }, "LLM judge"),
        h("p", {}, h("b", {}, "There is no expected output. "),
          "A second model (the judge) reads the input reviews and the generated output and scores the output ",
          h("b", {}, "against the input"), " from 0 to 1, following the metric's steps below. Pass = score ≥ threshold.")),
      h("div", {}, h("span", { class: "tag calib" }, "Calibration"),
        h("p", {}, "Turns it around: the output is ", h("b", {}, "fixed and hand-written"),
          ", and the expected value is the ", h("b", {}, "judge's verdict"),
          " (must pass / must fail). This tests the judge itself."))));
}

function metricsSection() {
  return h("section", {},
    h("h2", {}, "Metrics (evals/metrics.py, evals/tonight_metrics.py)"),
    h("div", { class: "metric-cards" }, (CAT.metrics || []).map(m => h("div", { class: "metric-card" },
      h("div", {}, m.judge === false ? h("span", { class: "tag exact" }, "Exact metric") : h("span", { class: "tag judge" }, "LLM judge"),
        " ", h("b", {}, m.result_name)),
      h("div", { class: "note" }, m.kind + " · compares " + m.compares + " · pass at ≥ " + m.threshold +
        (m.injection_only ? " · injection case only" : "") + (m.only === "cited" ? " · answers that cite a movie" : "") +
        (m.only === "retrieval" ? " · retrieval cases" : "")),
      h("ol", {}, m.steps.map(st => h("li", {}, st)))))));
}

function reviewList(reviews) {
  if (!reviews.length) return h("div", { class: "note" }, "(no saved run yet)");
  return h("ul", { class: "reviews" }, reviews.map(([r, t]) => h("li", {}, h("span", { class: "stars" }, stars(r)), t)));
}

function inputView(input) {
  if (input.query === undefined) return reviewList(input.reviews);
  return h("div", {}, h("pre", {}, input.query),
    input.context ? h("details", {}, h("summary", {}, "Candidate movies (" + input.context.length + ")"),
      h("pre", {}, input.context.join("\n\n"))) : "");
}

function testCard(c) {
  const latest = c.latest;
  const out = c.output;
  const outBody = out.kind === "fixed"
    ? h("pre", {}, out.text)
    : (latest ? h("div", {}, h("div", { class: "label-sm" }, "Latest output (" + latest.when + ")"), h("pre", {}, latest.output))
              : h("div", { class: "note" }, "(no saved run yet)"));
  const judgeItems = c.judge.map(j => {
    const spec = specByName.get(j.metric);
    const sc = latest && latest.scores[j.metric];
    return h("li", {},
      h("span", { class: "tag " + ("expect" in j ? "calib" : (spec && spec.judge === false ? "exact" : "judge")) },
        "expect" in j ? "Calibration" : (spec && spec.judge === false ? "Exact metric" : "LLM judge")),
      h("span", { class: "grow" }, h("b", {}, j.metric),
        h("span", { class: "muted" }, "expect" in j
          ? " — judge must " + (j.expect ? "PASS" : "FAIL") + " this output"
          : " — " + (spec && spec.compares ? spec.compares : "output vs. input reviews") + ", pass at ≥ " + (spec ? spec.threshold : "?"))),
      sc ? h("span", { class: "badge " + (sc.success ? "pass" : "fail") },
             sc.score === null || sc.score === undefined ? "?" : sc.score.toFixed(2)) : "");
  });
  return h("div", { class: "case", id: "test-" + c.name },
    h("div", { class: "head" },
      latest ? h("span", { class: "badge " + (latest.success ? "pass" : "fail") }, latest.success ? "PASS" : "FAIL")
             : h("span", { class: "badge err" }, "not saved"),
      h("span", { class: "name" }, c.name),
      h("span", { class: "muted" }, c.subtitle),
      latest ? h("a", { class: "link", onclick: () => select(latest.run, c.name) }, "open latest result") : ""),
    h("div", { class: "body" }, h("div", { class: "flow" },
      h("div", { class: "col" }, h("div", { class: "label-sm" }, c.input.query === undefined ? "1 · Input: reviews" : "1 · Input: request"),
        h("div", { class: "note" }, c.input.note), inputView(c.input)),
      h("div", { class: "arrow" }, "→"),
      h("div", { class: "col" }, h("div", { class: "label-sm" }, out.kind === "fixed" ? "2 · Output (hand-written)" : "2 · Output (generated)"),
        h("div", { class: "note" }, out.note), outBody),
      h("div", { class: "arrow" }, "→"),
      h("div", { class: "col" }, h("div", { class: "label-sm" }, "3 · Checks"),
        c.exact.length ? h("div", {},
          h("div", { class: "note" }, "Exact checks against expected values:"),
          h("ul", { class: "checks" }, c.exact.map(([field, rule]) => h("li", {},
            h("span", { class: "tag exact" }, "Exact"), h("span", { class: "grow" }, h("code", {}, field), " " + rule))))) : "",
        judgeItems.length ? h("div", { class: "note" }, c.exact.length ? "Then the metrics, with no expected output text:" : "Judge verdicts this case expects:") : "",
        judgeItems.length ? h("ul", { class: "checks" }, judgeItems) : ""))));
}

function testsView() {
  if (CAT.error) return [h("section", { class: "empty muted" }, CAT.error)];
  const groups = CAT.groups.map(g => h("section", {},
    h("h2", {}, g.title + " (" + g.cases.length + ") ", h("span", { class: "muted" }, "· evals/" + g.file)),
    h("p", { class: "muted group-about" }, g.about),
    g.cases.map(testCard)));
  return [legend(), ...groups, metricsSection()];
}

function render() {
  const main = document.getElementById("main");
  main.replaceChildren();
  renderTabs();
  if (view === "tests") { main.append(...testsView()); return; }
  if (!runs.length) {
    main.append(h("section", { class: "empty" }, "No saved runs yet. Run ", h("code", {}, "npm run eval"), " first."));
    return;
  }
  main.append(runsSection(), gridSection(), detailsSection());
}

document.getElementById("meta").textContent =
  runs.length + " saved run(s) from " + DATA.folder + " · page generated " + DATA.generated +
  " · regenerate with npm run eval:view";
render();
</script>
</body>
</html>
"""


if __name__ == "__main__":
    main()
