# MovieLens seed data

`npm run seed` loads about 400 movies and 100 viewers with their real rating history from two files in
`scripts/seed-catalog/`: `movielens-data.json` and `movielens-reviews.json`. The scripts here built them.
You only need them to change the selection.

| What | Where it comes from |
|---|---|
| Which movies, who rated what, how much and when | Real: MovieLens 32M |
| Director, cast, plot, description | Real: the movie's English Wikipedia article (`source`), shortened |
| Viewers' names | Made up (MovieLens users are anonymous) |
| Review texts | **Fictional**: written by a local model to match the real rating, stored with `sample: true` |

Changes made to the data: half-star ratings are rounded down (3.5 → 3), each movie has one genre
instead of several, and the rating date is used as the date the movie was watched. MovieLens users often
rate many movies in one sitting, so a date is not proof of when they saw it.

The length of the movies (`scripts/seed-catalog/runtimes.json`, minutes, for the whole seed catalog) comes
from Wikidata; `runtimes.py` builds it. Two titles have none there, so a length limit leaves them out.

## Rebuild

```bash
mkdir -p data/movielens     # gitignored
curl -o data/movielens/ml-32m.zip https://files.grouplens.org/datasets/movielens/ml-32m.zip   # 239 MB
python3 scripts/movielens/choose.py          # picks the movies and the viewers
python3 scripts/movielens/enrich.py          # Wikidata + Wikipedia; slow, they limit the request rate
python3 scripts/movielens/write_reviews.py   # sample reviews, needs Ollama with qwen2.5
python3 scripts/movielens/runtimes.py        # length of every seed movie, from Wikidata
npm run seed && npm run embed
```

## Licenses

- **MovieLens**: may be used for research and redistributed, also in changed form, **under the same
  conditions**. No commercial use without permission from GroupLens, no implied endorsement by the
  University of Minnesota, and publications must cite: F. Maxwell Harper and Joseph A. Konstan. 2015.
  *The MovieLens Datasets: History and Context.* ACM Transactions on Interactive Intelligent Systems 5, 4: 19:1–19:19.
  <https://doi.org/10.1145/2827872>. Full text:
  [ml-32m README](https://files.grouplens.org/datasets/movielens/ml-32m-README.html).
- **Wikipedia texts**: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Each movie in
  `movielens-data.json` links to its article, where the authors are listed. The texts were shortened.
- Wikidata: CC0.
