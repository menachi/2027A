"""
Shared setup for the DeepEval suite: DeepEval settings, the judge model, and a small client for
the running API (login, temporary movies with controlled reviews, summaries).

The evals exercise the real pipeline: Express API -> summary service -> prompt -> Ollama.
Requirements: MongoDB, the API (`npm run dev`), the seed data (`npm run seed`) and Ollama with
the judge model pulled. See evals/README.md.
"""

import os

# Must be set before deepeval is imported: no telemetry, judge runs locally ("llm" eval mode).
os.environ.setdefault("DEEPEVAL_TELEMETRY_OPT_OUT", "1")
os.environ.setdefault("DEEPEVAL_EVAL_MODE", "llm")
# A local judge call over 50 reviews can take minutes; DeepEval's default per-attempt timeout is too short.
os.environ.setdefault("DEEPEVAL_PER_ATTEMPT_TIMEOUT_SECONDS_OVERRIDE", "600")
# Keep every run as evals/results/test_run_<timestamp>.json (gitignored), so runs can be compared
# with `npm run eval:compare` and browsed with `npm run eval:view`.
os.environ.setdefault("DEEPEVAL_RESULTS_FOLDER", os.path.join(os.path.dirname(__file__), "results"))

import json
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass, field

import pytest
from deepeval.models import OllamaModel

API_URL = os.environ.get("EVAL_API_URL", "http://localhost:3000").rstrip("/")
OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")
# The judge must differ from (and be able to judge) the summarizer: llama3.1:8b failed the
# calibration test as a judge, see test_judge_calibration.py.
JUDGE_MODEL = os.environ.get("EVAL_JUDGE_MODEL", "qwen2.5-coder:7b-instruct-q8_0")

# Seed users (scripts/seed-data.ts). Each user can review a movie once, so a temporary movie
# can have at most this many reviews.
SEED_PASSWORD = "secret123"
SEED_EMAILS = [f"{name}@example.com" for name in ("alice", "bob", "carol", "dave", "erin", "frank")]


class ApiError(Exception):
    pass


def http(method: str, path: str, body=None, token: str | None = None, timeout: float = 300):
    """Minimal JSON HTTP call to the API (stdlib only)."""
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f"{API_URL}{path}", data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            raw = res.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as err:
        raise ApiError(f"{method} {path} -> {err.code}: {err.read().decode()[:300]}") from None


@dataclass
class Api:
    tokens: dict[str, str] = field(default_factory=dict)  # email -> access token

    def token(self, email: str = SEED_EMAILS[0]) -> str:
        if email not in self.tokens:
            res = http("POST", "/auth/login", {"email": email, "password": SEED_PASSWORD})
            self.tokens[email] = res["accessToken"]
        return self.tokens[email]

    def authed(self, method: str, path: str, body=None, email: str = SEED_EMAILS[0]):
        """An authenticated call. Access tokens expire after 15 minutes (JWT_ACCESS_EXPIRES_IN) and a
        full eval run takes longer, so on a 401 it logs in again and retries once."""
        try:
            return http(method, path, body, token=self.token(email))
        except ApiError as err:
            if "-> 401" not in str(err):
                raise
            self.tokens.pop(email, None)
            return http(method, path, body, token=self.token(email))

    def summary(self, movie_id: str) -> dict:
        # The first (uncached) summary takes 5-30 s on a local model.
        return self.authed("GET", f"/movies/{movie_id}/reviews/summary")

    def review_total(self, movie_id: str) -> int:
        return http("GET", f"/movies/{movie_id}/reviews?limit=1")["total"]

    def newest_reviews(self, movie_id: str, count: int) -> list[dict]:
        """The newest `count` reviews: the ones the summary service sent to the LLM."""
        reviews: list[dict] = []
        page = 1
        while len(reviews) < count:
            res = http("GET", f"/movies/{movie_id}/reviews?page={page}&limit=100")
            reviews += res["items"]
            if page * 100 >= res["total"]:
                break
            page += 1
        return reviews[:count]

    SEARCH_PATHS = {"rag": "/movies/search", "text": "/movies/search/text", "hybrid": "/movies/search/hybrid"}

    def search(self, q: str, mode: str = "rag", **params) -> dict:
        """GET /movies/search (mode "rag"), /movies/search/text or /movies/search/hybrid.
        503 (no mongot, Ollama down) skips the test with the reason."""
        query = urllib.parse.urlencode({"q": q, **{k: str(v).lower() if isinstance(v, bool) else v for k, v in params.items()}})
        try:
            return self.authed("GET", f"{self.SEARCH_PATHS[mode]}?{query}")
        except ApiError as err:
            if "-> 503" in str(err):
                pytest.skip(f"Search unavailable: {err}")
            raise

    def movie(self, movie_id: str) -> dict:
        return http("GET", f"/movies/{movie_id}")

    def movie_titles(self) -> list[str]:
        return [m["title"] for m in http("GET", "/movies")]

    def movie_by_title(self, title: str) -> dict:
        movies = http("GET", "/movies")
        match = next((m for m in movies if m["title"] == title), None)
        if match is None:
            pytest.skip(f'Seed movie "{title}" not found: run `npm run seed`')
        return match


@pytest.fixture(scope="session")
def api() -> Api:
    try:
        http("GET", "/movies", timeout=5)
    except (urllib.error.URLError, ApiError) as err:
        pytest.exit(f"API not reachable at {API_URL} ({err}). Start it with `npm run dev`.", returncode=2)
    return Api()


@pytest.fixture(scope="session")
def judge() -> OllamaModel:
    try:
        with urllib.request.urlopen(f"{OLLAMA_URL}/api/tags", timeout=5) as res:
            models = [m["name"] for m in json.loads(res.read())["models"]]
    except urllib.error.URLError:
        pytest.exit(f"Ollama not reachable at {OLLAMA_URL}. Start Ollama first.", returncode=2)
    if JUDGE_MODEL not in models:
        pytest.exit(f"Judge model {JUDGE_MODEL} is not pulled: run `ollama pull {JUDGE_MODEL}`.", returncode=2)
    # num_ctx: Ollama's default context is small and silently truncates long prompts
    # (same lesson as src/llm/ollama.client.ts); the judge reads up to 50 reviews.
    return OllamaModel(
        model=JUDGE_MODEL,
        base_url=OLLAMA_URL,
        temperature=0,
        generation_kwargs={"num_ctx": 16384},
    )


@pytest.fixture
def temp_movie(api: Api):
    """Factory: creates a movie with the given (rating, text) reviews, one per seed user.
    Deleted after the test (deleteMovie cascades to its reviews and cached summary)."""
    created: list[str] = []

    def make(title: str, reviews: list[tuple[int, str]]) -> str:
        assert len(reviews) <= len(SEED_EMAILS), "one review per seed user"
        movie = api.authed("POST", "/movies", {"title": f"[eval] {title}"})
        created.append(movie["_id"])
        for email, (rating, text) in zip(SEED_EMAILS, reviews):
            api.authed("POST", f"/movies/{movie['_id']}/reviews", {"rating": rating, "text": text}, email=email)
        return movie["_id"]

    yield make
    for movie_id in created:
        api.authed("DELETE", f"/movies/{movie_id}")
