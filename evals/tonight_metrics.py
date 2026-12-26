"""
Metrics for the "Tonight" recommender (POST /agent/tonight): they judge the path the run took,
not only its answer. All but Task Completion are plain code, so they are exact and cost nothing.
"""

from deepeval.metrics import BaseMetric, TaskCompletionMetric, ToolCorrectnessMetric

TASK_COMPLETION_THRESHOLD = 0.6
EFFICIENCY_THRESHOLD = 0.4
FREE_REVIEW_CHECKS = 3


class RulesMetric(BaseMetric):
    """Deterministic, no judge: the share of rules the run kept. All of them must hold, so the
    threshold is 1. The verdicts come from additional_metadata[key] as (rule, ok, detail)."""

    _required_params = []

    def __init__(self, name: str, key: str):
        self.name, self.key = name, key
        self.threshold = 1.0
        self.include_reason = True
        self.async_mode = False
        self.evaluation_model = "none (deterministic)"

    def measure(self, test_case, *args, **kwargs) -> float:
        rules = (test_case.additional_metadata or {})[self.key]
        broken = [f"{rule} ({detail})" for rule, ok, detail in rules if not ok]
        self.score = (len(rules) - len(broken)) / len(rules)
        self.success = not broken
        kept = "; ".join(rule for rule, _, _ in rules)
        self.reason = "Broken: " + "; ".join(broken) if broken else f"All {len(rules)} rules kept: {kept}"
        return self.score

    async def a_measure(self, test_case, *args, **kwargs) -> float:
        return self.measure(test_case)

    def is_successful(self) -> bool:
        return bool(self.success)

    @property
    def __name__(self):
        return self.name


class EfficiencyMetric(BaseMetric):
    """Deterministic: the fewest tool calls that do the job / the tool calls the run made. Up to 3
    review checks are free. The time and the tokens are reported in the reason."""

    _required_params = []

    def __init__(self, threshold: float = EFFICIENCY_THRESHOLD):
        self.threshold = threshold
        self.include_reason = True
        self.async_mode = False
        self.evaluation_model = "none (deterministic)"

    def measure(self, test_case, *args, **kwargs) -> float:
        meta = test_case.additional_metadata
        usage, needed = meta["usage"], meta["needed_calls"]
        made = usage["toolCalls"] - min(usage["toolCounts"]["summarize_reviews"], FREE_REVIEW_CHECKS)
        self.score = min(1.0, needed / made) if made else 0.0
        self.success = self.score >= self.threshold
        tokens = usage["inputTokens"] + usage["outputTokens"]
        self.reason = (f"{made} tool calls besides review checks, {needed} needed. "
                       f"{usage['llmCalls']} model calls, {tokens} tokens, {usage['ms'] / 1000:.0f} s")
        return self.score

    async def a_measure(self, test_case, *args, **kwargs) -> float:
        return self.measure(test_case)

    def is_successful(self) -> bool:
        return bool(self.success)

    @property
    def __name__(self):
        return "Efficiency"


def tonight_metrics(judge):
    """The metrics of one run that need no judge call. ToolCorrectness only compares tool names, in
    code; it still wants a model object, or it would look for an OpenAI key."""
    return [
        ToolCorrectnessMetric(threshold=1.0, model=judge, async_mode=False),
        RulesMetric("Path rules", "path_rules"),
        RulesMetric("Answer rules", "answer_rules"),
        EfficiencyMetric(),
    ]


# With no task of its own the judge infers one from the trajectory and rewards calling the right
# tools: it gave 0.7 to a horror movie recommended for "a comedy". It needs the limits spelled out.
LIMITS_TASK = (
    'Recommend 1 to 3 movies that meet EVERY condition of the request "{request}" (genre, release years, mood). '
    "Calling the right tools is not enough: the outcome is only the list of recommended movies. A recommended "
    "movie of another genre or from other years means the task failed (score 0 to 0.3)."
)


def task_completion_metric(judge, request: str, has_limits: bool):
    """`has_limits`: the request names a genre or years. Open requests keep the inferred task,
    because the strict one fails good answers to them (no condition to meet)."""
    task = LIMITS_TASK.format(request=request) if has_limits else None
    return TaskCompletionMetric(threshold=TASK_COMPLETION_THRESHOLD, model=judge, async_mode=False, task=task)


# Shown on the report's Tests page, like METRIC_SPECS in metrics.py.
TONIGHT_METRIC_SPECS = [
    {
        "key": "tool_correctness",
        "result_name": "Tool Correctness",
        "kind": "DeepEval ToolCorrectnessMetric (code only)",
        "judge": False,
        "threshold": 1.0,
        "compares": "the tools the run called vs. the tools the task needs",
        "steps": [
            "List the tools the request needs (written in the test).",
            "Score = needed tools that were called / needed tools.",
        ],
        "only": None,
    },
    {
        "key": "path_rules",
        "result_name": "Path rules",
        "kind": "Deterministic metric (no judge)",
        "judge": False,
        "threshold": 1.0,
        "compares": "the trajectory vs. rules written in the test",
        "steps": [
            "The history was read, the arguments are right (e.g. year_min for 'recent'), no limit the user "
            "didn't ask for, and the run ended by itself, not on a limit.",
            "Score = rules kept / rules.",
        ],
        "only": None,
    },
    {
        "key": "answer_rules",
        "result_name": "Answer rules",
        "kind": "Deterministic metric (no judge)",
        "judge": False,
        "threshold": 1.0,
        "compares": "the picks vs. the user's diary and the request's limits",
        "steps": [
            "No pick was already seen, every pick is within the limits, and nothing is recommended when nothing fits.",
            "Score = rules kept / rules.",
        ],
        "only": None,
    },
    {
        "key": "efficiency",
        "result_name": "Efficiency",
        "kind": "Deterministic metric (no judge)",
        "judge": False,
        "threshold": EFFICIENCY_THRESHOLD,
        "compares": "the tool calls made vs. the fewest that do the job",
        "steps": ["Score = needed tool calls / tool calls made (up to 3 review checks are free)."],
        "only": None,
    },
    {
        "key": "task_completion",
        "result_name": "Task Completion",
        "kind": "DeepEval TaskCompletionMetric",
        "judge": True,
        "threshold": TASK_COMPLETION_THRESHOLD,
        "compares": "the task vs. the outcome, read from the whole trajectory",
        "steps": [
            "The judge extracts what the run achieved from the trajectory. The task is written in the metric when "
            "the request names limits, and inferred by the judge when it doesn't.",
            "It scores how closely the outcome matches the task (first run of each case only).",
        ],
        "only": "first",
    },
]
