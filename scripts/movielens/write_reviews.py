"""
Step 3: writes SAMPLE reviews for part of the MovieLens ratings. MovieLens has no review texts, so
these are fictional: a local model (Ollama) writes each one to match the real rating. They are stored
with `sample: true` and shown with a "sample" badge.

  python3 scripts/movielens/write_reviews.py   -> scripts/seed-catalog/movielens-reviews.json

Only the movies added from MovieLens get them (the older seed movies have hand-written ones). The
choice of ratings is deterministic, the texts aren't. Finished reviews are kept, so it can be resumed.
"""

import json
import random
import re
import urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "scripts/seed-catalog/movielens-data.json"
OUT = ROOT / "scripts/seed-catalog/movielens-reviews.json"
MODEL = "qwen2.5"
PER_MOVIE = 2

FEELING = {
    1: "You hated it. Only complaints.",
    2: "You were disappointed. Mostly complaints, at most one small good word.",
    3: "It was just OK. One thing you liked and one that bothered you.",
    4: "You liked it a lot. Mostly praise, one small reservation is fine.",
    5: "You loved it. Only praise.",
}
ASPECTS = ["the acting", "the pacing", "the story", "the mood", "the ending, without giving it away", "the characters",
           "the look of the film", "how it made you feel", "the dialogue", "whether you would watch it again"]
STYLES = ["one short, blunt sentence", "two casual sentences", "two or three thoughtful sentences",
          "two sentences that mention when or with whom you watched it", "three relaxed sentences, like telling a friend"]
BANNED = re.compile(r"\bstars?\b|/5|/10|\bas an ai\b|\brating\b|[\u3400-\u9fff]", re.I)


def ask(movie, rating, rng, avoid) -> str:
    cast = ", ".join(f"{c['actor']} as {c['role']}" if c.get("role") else c["actor"] for c in movie["cast"][:4])
    prompt = (
        f"Film: {movie['title']} ({movie['year']}), {movie['genre']}, directed by {movie['director']}.\nCast: {cast}.\n"
        f"What it is about: {movie['description']}\n\n"
        f"Write a viewer's review of it. {FEELING[rating]} Write about {rng.choice(ASPECTS)}. Length and tone: {rng.choice(STYLES)}.\n"
        "Rules: plain English, first person, no spoilers, no score or stars, no hashtags or emoji. State no fact about the film "
        "that isn't above. Don't retell the plot. Don't start with the film's title"
        + (f' or with "{avoid}"' if avoid else "") + ". Return only the review."
    )
    body = {"model": MODEL, "stream": False, "messages": [{"role": "user", "content": prompt}],
            "options": {"num_ctx": 2048, "num_predict": 160, "temperature": 0.9, "seed": rng.randrange(1 << 30)}}
    req = urllib.request.Request("http://localhost:11434/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as res:
        return re.sub(r"\s+", " ", json.load(res)["message"]["content"]).strip().strip('"').strip()


def unknown_names(text: str, movie) -> list:
    """Names of people or works in the text that the prompt didn't give: the model made them up
    (it credited one film's photography to somebody who never worked on it)."""
    known = " ".join([movie["title"], movie["director"], movie["description"], movie["plot"], *(f"{c['actor']} {c.get('role', '')}" for c in movie["cast"])])
    words = set(re.findall(r"\w+", known)) | {"New", "Year", "Eve", "Christmas", "Friday", "Saturday", "Sunday", "Night", "Valentine", "Netflix"}
    names = re.findall(r"\b[A-Z][^\W\d_]+(?: [A-Z][^\W\d_]+)+", text)
    return [n for n in names if any(w not in words for w in n.split())]



def main():
    data = json.loads(DATA.read_text())
    movies = {(m["title"], m["year"]): m for m in data["movies"]}
    done = {(r["user"], r["title"], r["year"]): r for r in json.loads(OUT.read_text())} if OUT.exists() else {}

    by_movie = {}
    for user, ratings in enumerate(data["ratings"]):
        for index, rating, _at in ratings:
            key = tuple(data["index"][index])
            if key in movies:
                by_movie.setdefault(key, []).append((user, rating))
    rng, wrote, jobs = random.Random(2027), Counter(), []
    for key, raters in by_movie.items():
        rng.shuffle(raters)
        for user, rating in sorted(raters, key=lambda r: wrote[r[0]])[:PER_MOVIE]:  # spread over the users
            wrote[user] += 1
            jobs.append((user, *key, rating))
    print(len(jobs), "reviews to have,", len(done), "already written", flush=True)

    result, openings = [], Counter()
    for n, (user, title, year, rating) in enumerate(jobs, 1):
        old = done.get((user, title, year))
        text = old["text"] if old and old["rating"] == rating else ""
        r = random.Random(f"{user}-{title}-{year}")
        for _ in range(5):
            if 20 <= len(text) <= 700 and not BANNED.search(text) and not unknown_names(text, movies[title, year]) and openings[" ".join(text.split()[:3])] < 12:
                break
            common = openings.most_common(1)
            text = ask(movies[title, year], rating, r, common[0][0] if common and common[0][1] > 5 else "")
        else:
            print("  skipped:", title, "|", text[:80], flush=True)
            continue
        openings[" ".join(text.split()[:3])] += 1
        result.append({"user": user, "title": title, "year": year, "rating": rating, "text": text})
        if n % 25 == 0 or n == len(jobs):
            print(n, flush=True)
            OUT.write_text(json.dumps(result + [d for k, d in done.items() if k not in {(x["user"], x["title"], x["year"]) for x in result}],
                                      ensure_ascii=False, indent=0) + "\n")
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=0) + "\n")
    print(len(result), "reviews;", Counter(r["rating"] for r in result), "most common openings:", openings.most_common(5))


if __name__ == "__main__":
    main()
