"""
Step 1 of building the MovieLens seed data: picks the movies and users from MovieLens 32M.

  curl -o data/movielens/ml-32m.zip https://files.grouplens.org/datasets/movielens/ml-32m.zip
  python3 scripts/movielens/choose.py          -> data/movielens/selected.json
  python3 scripts/movielens/enrich.py          -> scripts/seed-catalog/movielens-data.json

Deterministic: the same zip gives the same selection. Movies: our own catalog plus the most rated
ones, mostly from 2016 on. Users: a spread from light to heavy raters. See README.md for the license.
"""

import csv
import glob
import io
import json
import random
import re
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ZIP = ROOT / "data/movielens/ml-32m.zip"
OUT = ROOT / "data/movielens/selected.json"

RECENT_FROM = 2016
NEW_RECENT, NEW_OLDER = 260, 140  # movies added on top of the existing catalog
# (users, fewest, most) by how many of the selected movies they rated.
USER_GROUPS = [(35, 12, 30), (40, 31, 80), (25, 81, 200)]
ACTIVE_SINCE = 1546300800  # 2019-01-01: rated something since, so recent movies appear in histories

# MovieLens spells or dates these differently from our catalog.
ALIASES = {
    ("Star Wars", 1977): "Star Wars: Episode IV - A New Hope",
    ("The Empire Strikes Back", 1980): "Star Wars: Episode V - The Empire Strikes Back",
    ("Harry Potter and the Philosopher's Stone", 2001): "Harry Potter and the Sorcerer's Stone",
    ("Se7en", 1995): "Seven",
}


def norm(title: str) -> str:
    title = re.sub(r"\s*\(.*?\)", "", title)
    title = re.sub(r"^(.*), (The|A|An)$", r"\2 \1", title)
    return re.sub(r"[^a-z0-9]", "", title.lower())


def our_movies():
    files = [str(ROOT / "scripts/seed-data.ts"), *sorted(glob.glob(str(ROOT / "scripts/seed-catalog/*.ts")))]
    text = "".join(Path(f).read_text() for f in files)
    return [(t, int(y)) for t, y in re.findall(r'title: "([^"]+)",\s*year: (\d+)', text)]


def main():
    z = zipfile.ZipFile(ZIP)

    def rows(name):
        return csv.reader(io.TextIOWrapper(z.open(f"ml-32m/{name}.csv"), "utf8"))

    movies = {}
    for movie_id, title, genres in rows("movies"):
        m = re.match(r"(.*) \((\d{4})\)\s*$", title)
        if m:
            movies[movie_id] = {"title": m[1], "year": int(m[2]), "genres": genres.split("|")}
    imdb = {r[0]: "tt" + r[1] for r in rows("links")}
    print(len(movies), "movies")

    count, last, per_user = Counter(), {}, defaultdict(list)
    ratings = rows("ratings")
    next(ratings)
    for user, movie, rating, at in ratings:
        count[movie] += 1
        per_user[user].append((movie, rating, at))
    print(sum(count.values()), "ratings,", len(per_user), "users")

    by_key = {}
    for movie_id, m in movies.items():
        key = (norm(m["title"]), m["year"])
        if key not in by_key or count[movie_id] > count[by_key[key]]:
            by_key[key] = movie_id
    chosen, missing = {}, []
    for title, year in our_movies():
        movie_id = by_key.get((norm(ALIASES.get((title, year), title)), year))
        if movie_id:
            chosen[movie_id] = {"title": title, "year": year}
        else:
            missing.append((title, year))
    print("ours not found in MovieLens:", missing)

    for limit, keep in ((NEW_RECENT, lambda y: y >= RECENT_FROM), (NEW_OLDER, lambda y: y < RECENT_FROM)):
        added = 0
        for movie_id, _ in count.most_common():
            if added == limit:
                break
            m = movies.get(movie_id)
            if not m or movie_id in chosen or not keep(m["year"]) or "Documentary" in m["genres"]:
                continue
            chosen[movie_id] = None
            added += 1

    rng = random.Random(2027)
    picked, sizes = [], {}
    for user, rated in per_user.items():
        if max(int(at) for *_, at in rated) >= ACTIVE_SINCE:
            sizes[user] = sum(m in chosen for m, *_ in rated)
    for how_many, low, high in USER_GROUPS:
        pool = sorted((u for u, n in sizes.items() if low <= n <= high), key=int)
        picked += rng.sample(pool, how_many)

    OUT.write_text(json.dumps({
        "movies": [{"id": i, "imdb": imdb[i], "ours": own, "ratings": count[i], **movies[i]} for i, own in chosen.items()],
        # MovieLens' own user ids are dropped: they aren't needed.
        "users": [[[m, float(r), int(at)] for m, r, at in per_user[u] if m in chosen] for u in picked],
    }))
    print(len(chosen), "movies,", len(picked), "users,", sum(sizes[u] for u in picked), "ratings kept")


if __name__ == "__main__":
    main()
