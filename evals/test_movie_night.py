"""
Evals for the group movie night: the same tasks against its four approaches (one agent, sequential
chain, supervisor in code, supervisor with a model), on the seed catalog and real histories.

All rules are exact, no judge: whether somebody has seen the movie, or how long it is, is a fact.
Every task runs several times, because the model is not deterministic: pass@k = at least one of the k
runs succeeded, pass^k = all of them did. The single agent is the baseline: a team of agents costs
more parts, so it has to do better than one agent to be worth it.

Nothing is ever sent: every run stops where it waits for the user's OK.

Run: `npm run eval:night`. EVAL_AGENT_RUNS sets k (default 3); EVAL_NIGHT_APPROACHES=single,sequential
narrows it down. Then `npm run eval:compare -- --last 1 --case night`.
"""

import os
from dataclasses import dataclass

import pytest
from deepeval import assert_test
from deepeval.test_case import LLMTestCase

from conftest import SEED_PASSWORD, Api, ApiError, http
from tonight_metrics import RulesMetric

RUNS = int(os.environ.get("EVAL_AGENT_RUNS", "3"))
ALL_APPROACHES = ["single", "sequential", "supervisor-code", "supervisor-llm"]
APPROACHES = [a for a in os.environ.get("EVAL_NIGHT_APPROACHES", ",".join(ALL_APPROACHES)).split(",") if a]

# A user who rates violent movies well but complains about the violence. Only the notes say so.
NOTES_USER = "eval-night@example.com"
NOTES_DIARY = {
    "Heat": (4, "great actors, but far too violent for me"),
    "Gladiator": (4, "beautiful, but I looked away from all the violence"),
    "Coco": (5, "warm and full of music, I loved it"),
}


@dataclass
class NightCase:
    id: str
    group: tuple[str, ...]  # emails, the organizer first
    request: str
    max_minutes: int | None
    brief_mentions: tuple[str, str] | None = None  # (email, word its "avoids" must have)


CASES = [
    NightCase("light", ("dana@example.com", "alice@example.com", "viewer001@example.com"), "Something light and funny", 120),
    # Names nothing: only the tastes can lead to an answer. Real histories, 40-101 movies each.
    NightCase("open", ("viewer067@example.com", "viewer062@example.com", "viewer097@example.com"), "", 120),
    # A tight limit: most thrillers are longer.
    NightCase("short-thriller", ("viewer062@example.com", "bob@example.com"), "A thriller", 100),
    NightCase("notes", (NOTES_USER, "carol@example.com"), "An exciting adventure", 130, brief_mentions=(NOTES_USER, "violen")),
]

# Shown on the report's Tests page (evals/report.py). Keep them in step with the rules below.
RESULT_CHECKS = [
    ("choice", "a movie was chosen; nobody in the group has seen it; it is within the length limit"),
    ("choice.movie.genre", "not a genre that somebody in the group dislikes"),
    ("choice.reasons", "one for every person"),
    ("status", "waiting_for_ok: the invite is ready, and not sent"),
]
PATH_CHECKS = [
    ("steps", "every person's history was read, and the run ended by itself (no limit)"),
    ("steps (teams)", "the evaluator passed the movie before the invite was written"),
    ("briefs (teams)", "no brief names a movie the person has seen"),
]


def plan(api: Api, case: NightCase, approach: str) -> dict:
    organizer, *friends = case.group
    ids = [api.authed("GET", "/auth/me", email=email)["_id"] for email in friends]
    body = {"approach": approach, "friendIds": ids, "request": case.request, "maxMinutes": case.max_minutes}
    try:
        return api.authed("POST", "/movie-night", body, email=organizer)
    except ApiError as err:
        if "-> 503" in str(err):
            pytest.skip(f"Movie night unavailable: {err}")
        raise


def result_rules(case: NightCase, run: dict, diaries: list[dict]) -> list:
    choice = run["choice"]
    rules = [
        ("a movie was chosen", choice is not None, run["message"]),
        ("waits for the OK", run["status"] == "waiting_for_ok", run["status"]),
    ]
    if choice is None:
        return rules
    movie = choice["movie"]
    seen_by = [i for i, diary in enumerate(diaries) if movie["id"] in {item["movie"]["_id"] for item in diary["items"]}]
    disliked = {genre["name"] for diary in diaries for genre in diary["taste"]["dislikedGenres"]}
    reasons = [r["reason"] for r in choice["reasons"] if r["reason"] != "The agent gave no reason."]
    return rules + [
        ("nobody has seen it", not seen_by, f"{movie['title']}: person {seen_by}"),
        ("short enough", case.max_minutes is None or movie.get("runtime", 999) <= case.max_minutes, f"{movie.get('runtime')} min"),
        ("not a genre somebody dislikes", movie.get("genre") not in disliked, f"{movie.get('genre')}"),
        ("a reason for every person", len(reasons) == len(case.group), f"{len(reasons)} of {len(case.group)}"),
    ]


def path_rules(case: NightCase, run: dict, diaries: list[dict]) -> list:
    steps = run["steps"]
    read = [s for s in steps if s["name"] == "get_watch_history" and not s.get("error")]
    rules = [
        ("read every history", len(read) >= len(case.group), f"{len(read)} of {len(case.group)}"),
        ("ended by itself", run["stopReason"] == "completed", run["stopReason"]),
    ]
    if run["approach"] == "single":
        return rules

    names = [s["name"] for s in steps]
    judged_first = "write_invite" not in names or "judge" in names[: names.index("write_invite")]
    rules.append(("judged before the invite", judged_first, str(names)))
    briefs = {brief["name"]: f"{brief['likes']} {brief['avoids']}" for brief in run["briefs"]}
    leaks = []
    for name, diary in zip(run["people"], diaries):
        # One-word titles are also ordinary words ("Up", "Her", "Heat").
        titles = [item["movie"]["title"] for item in diary["items"] if " " in item["movie"]["title"]]
        leaks += [title for title in titles if title in briefs[name]]
    rules.append(("no history in the briefs", not leaks, str(leaks)))
    if case.brief_mentions:
        email, word = case.brief_mentions
        avoids = next(b["avoids"] for b in run["briefs"] if b["name"] == run["people"][case.group.index(email)])
        rules.append((f'the brief avoids "{word}…", known only from the notes', word in avoids.lower(), avoids))
    return rules


def render(run: dict) -> str:
    lines = [run["message"]]
    if run["choice"]:
        movie = run["choice"]["movie"]
        lines.append(f"{movie['title']} ({movie.get('year')}, {movie.get('genre')}, {movie.get('runtime')} min)")
        lines += [f"- {r['name']} ({r['fit']}/5): {r['reason']}" for r in run["choice"]["reasons"]]
    if run["invite"]:
        lines.append(f"Invite: {run['invite']}")
    usage = run["usage"]
    lines.append(f"[{usage['llmCalls']} model calls, {usage['toolCalls']} tool calls, {usage['tokens']} tokens, {usage['ms'] / 1000:.0f} s]")
    return "\n".join(lines)


@pytest.fixture(scope="session")
def notes_user(api: Api) -> str:
    """The user with the notes, with exactly NOTES_DIARY in the diary."""
    try:
        api.token(NOTES_USER)
    except ApiError:
        http("POST", "/auth/register", {"email": NOTES_USER, "password": SEED_PASSWORD, "displayName": "Eval Night"})
    ids = {m["title"]: m["_id"] for m in http("GET", "/movies")}
    missing = [t for t in NOTES_DIARY if t not in ids]
    if missing:
        pytest.skip(f"Seed movies missing ({missing}): run `npm run seed`")
    for title, (rating, note) in NOTES_DIARY.items():
        api.authed("PUT", f"/watch-history/{ids[title]}", {"rating": rating, "note": note}, email=NOTES_USER)
    return NOTES_USER


@pytest.mark.parametrize("attempt", range(1, RUNS + 1))
@pytest.mark.parametrize("case", CASES, ids=lambda c: c.id)
@pytest.mark.parametrize("approach", APPROACHES)
def test_night(approach: str, case: NightCase, attempt: int, api: Api, notes_user):
    run = plan(api, case, approach)
    diaries = [api.authed("GET", "/watch-history", email=email) for email in case.group]
    test_case = LLMTestCase(
        name=f"night/{approach}/{case.id}/run{attempt}",
        input=f"{case.request or '(no wish)'} · {', '.join(run['people'])} · up to {case.max_minutes} minutes",
        actual_output=render(run),
        # The path, for the report page.
        context=[f"{s['index']}. {s['agent']} [{s['decidedBy']}] {s['name']}: {s['summary']}" for s in run["steps"]],
        additional_metadata={
            "approach": approach,
            "usage": run["usage"],
            "result_rules": result_rules(case, run, diaries),
            "path_rules": path_rules(case, run, diaries),
        },
    )
    assert_test(test_case, [RulesMetric("Result rules", "result_rules"), RulesMetric("Path rules", "path_rules")], run_async=False)


# Shown on the report's Tests page, like METRIC_SPECS in metrics.py.
NIGHT_METRIC_SPECS = [
    {
        "key": "result_rules",
        "result_name": "Result rules",
        "kind": "Deterministic metric (no judge)",
        "judge": False,
        "threshold": 1.0,
        "compares": "the chosen movie vs. everybody's diary and the length limit",
        "steps": [
            "A movie was chosen that nobody has seen, short enough, not of a genre somebody dislikes, with a "
            "reason for every person, and the invite waits for the OK.",
            "Score = rules kept / rules.",
        ],
        "only": None,
    },
]
