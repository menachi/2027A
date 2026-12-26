"""
Step 2: adds the details MovieLens doesn't have (director, cast, plot, description) from Wikipedia,
matched by IMDb id through Wikidata, and writes the data set `npm run seed` loads.

Reads data/movielens/selected.json (choose.py), caches the downloaded texts in data/movielens/cache/
and writes scripts/seed-catalog/movielens-data.json. Texts are taken from Wikipedia (CC BY-SA 4.0,
shortened): every movie keeps the URL of its article as `source`. See README.md.
"""

import html
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "data/movielens"
CACHE = WORK / "cache"
OUT = ROOT / "scripts/seed-catalog/movielens-data.json"
AGENT = {"User-Agent": "movie-reviews-class-project/1.0 (python-urllib)"}

# Our movies have one genre. MovieLens lists several, alphabetically: the most telling one wins.
GENRES = ["Animation", "Western", "Horror", "Musical", "War", "Sci-Fi", "Fantasy", "Crime", "Comedy", "Mystery",
          "Thriller", "Action", "Adventure", "Romance", "Drama"]
MAX_PLOT, MAX_DESCRIPTION, MAX_CAST = 10_000, 600, 12


def fetch(url: str):
    """One polite request: a short pause before each, and the server's own waiting time after a 429."""
    for attempt in range(5):
        time.sleep(0.7)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=30) as res:
                return json.load(res)
        except (urllib.error.URLError, TimeoutError) as err:
            if getattr(err, "code", 0) in (400, 404):
                raise
            error = err
            wait = err.headers.get("Retry-After", "") if isinstance(err, urllib.error.HTTPError) else ""
            wait = int(wait) if wait.isdigit() else 5 * (attempt + 1)
            print(f"  {err}; waiting {wait} s", flush=True)
            time.sleep(min(wait, 120))
    raise RuntimeError(f"No answer from {url[:80]}: {error}")


def cached(name: str, load):
    path = CACHE / f"{name}.json"
    if not path.exists():
        path.write_text(json.dumps(load()))
    return json.loads(path.read_text())


def entities(ids, props: str) -> dict:
    ids, found = list(ids), {}
    for i in range(0, len(ids), 50):  # the API's limit per request
        found |= fetch("https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({
            "action": "wbgetentities", "props": props, "languages": "en|mul", "sitefilter": "enwiki", "format": "json",
            "ids": "|".join(ids[i:i + 50])}))["entities"]
    return found


def wikidata(imdb_ids):
    """imdb id -> {article, director, cast}. SPARQL only maps the ids: with the people and articles
    joined in the query, the query service times out."""
    values = " ".join(f'"{i}"' for i in imdb_ids)
    query = f"SELECT ?imdb ?film WHERE {{ VALUES ?imdb {{ {values} }} ?film wdt:P345 ?imdb . }}"
    rows = fetch("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(query))["results"]["bindings"]
    films = {r["film"]["value"].rsplit("/", 1)[1]: r["imdb"]["value"] for r in rows}

    def people(entity, prop):
        values = [c["mainsnak"].get("datavalue", {}).get("value", {}).get("id") for c in entity["claims"].get(prop, [])]
        return [v for v in values if v]

    raw = {films[q]: e for q, e in entities(films, "sitelinks|claims").items() if e.get("sitelinks", {}).get("enwiki")}
    picked = {imdb: (people(e, "P57"), people(e, "P161")[:6]) for imdb, e in raw.items()}
    named = entities(sorted({p for pair in picked.values() for ps in pair for p in ps}), "labels")

    def names(ps):
        # "mul" is the label for all languages: names spelled the same everywhere often have only that.
        labels = [named[p].get("labels", {}) for p in ps]
        return [(x.get("en") or x["mul"])["value"] for x in labels if "en" in x or "mul" in x]

    return {imdb: {
        "article": "https://en.wikipedia.org/wiki/" + urllib.parse.quote(e["sitelinks"]["enwiki"]["title"].replace(" ", "_"), safe="(),:!'"),
        "director": names(picked[imdb][0]), "cast": names(picked[imdb][1]),
    } for imdb, e in raw.items()}


def article_texts(articles) -> dict:
    """article URL -> plain text. 50 wikitexts per request: one request per article hits the rate limit."""
    titles = {urllib.parse.unquote(a.rsplit("/wiki/", 1)[1]).replace("_", " "): a for a in articles}
    params = {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "format": "json",
              "formatversion": 2, "titles": "|".join(titles)}
    found, more = {}, {}
    while True:
        res = fetch("https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode({**params, **more}))
        for page in res["query"]["pages"]:
            if "revisions" in page:
                found[titles[page["title"]]] = plain(page["revisions"][0]["slots"]["main"]["content"])
        if "continue" not in res:
            return found
        more = res["continue"]


def plain(wikitext: str) -> str:
    """Wikitext -> readable text, good enough for the lead, the plot and the cast list."""
    t = re.sub(r"<!--.*?-->", "", wikitext, flags=re.S)
    t = re.sub(r"<ref[^>]*/>|<ref.*?</ref>", "", t, flags=re.S)
    t = re.sub(r"\{\{(?:nbsp|spaces?)\}\}", " ", t, flags=re.I)
    t = re.sub(r"\{\{(?:snd|spaced ?ndash|ndash|endash)\}\}", " – ", t, flags=re.I)
    t = re.sub(r"\{\{(?:'|')s?\}\}", "'", t)
    # Templates that only wrap or format a text keep it: {{ill|Name|fr}}, {{lang|fr|Texte}}, {{nowrap|text}}...
    t = re.sub(r"\{\{(?:ill|interlanguage link|nowrap|small|visible anchor|vanchor|anchored)\|([^{}|]*)[^{}]*\}\}", r"\1", t, flags=re.I)
    t = re.sub(r"\{\{(?:lang|transl(?:iteration)?)\|[^{}|]*\|([^{}|]*)[^{}]*\}\}", r"\1", t, flags=re.I)
    for _ in range(12):  # innermost first; the templates around a list keep the list
        t = re.sub(r"\{\{(?:cast ?list(?:ing)?|plain ?list|columns-list|unbulleted list)\s*\|((?=[^{}]*\n\s*\*)[^{}]*)\}\}", r"\1", t, flags=re.I)
        t, n = re.subn(r"\{\{[^{}]*\}\}", "", t)
        if not n:
            break
    t = re.sub(r"\{\|.*?\n\|\}", "", t, flags=re.S)
    t = re.sub(r"\[\[(?:File|Image):(?:[^\[\]]|\[\[[^\]]*\]\])*\]\]", "", t, flags=re.I)
    t = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", t)
    t = re.sub(r"<br ?/?>", " ", t)
    t = re.sub(r"</?[a-zA-Z][^>]*>", "", t)
    t = html.unescape(t.replace("'''", "").replace("''", "")).replace("\xa0", " ")
    t = re.sub(r"^[*#:;]+\s*", "", t, flags=re.M)
    return re.sub(r"^\}\}\s*$", "", t, flags=re.M).strip()


def sections(text: str) -> dict:
    """Heading -> text; "" is the lead. Sub-headings stay inside their section."""
    parts = re.split(r"^==\s*([^=].*?)\s*==\s*$", text, flags=re.M)
    result = {"": parts[0].strip()}
    for heading, body in zip(parts[1::2], parts[2::2]):
        result.setdefault(heading.strip().lower(), re.sub(r"^===+.*?===+\s*$", "", body, flags=re.M).strip())
    return result


def sentences(text: str):
    text = re.sub(r"\s+", " ", text)
    return re.split(r"(?<=[a-z0-9)\"”’][.!?])\s+(?=[A-Z\"“])", text)


def shorten(items, limit: int) -> str:
    out = ""
    for s in items:
        if len(out) + len(s) + 1 > limit:
            break
        out = f"{out} {s}".strip()
    return out


STORY = re.compile(r"\b(follows|centers on|centres on|revolves around|tells the story|tells of|depicts|chronicles|the plot|the story|"
                   r"in the film|set in|is about|plays? an?)\b", re.I)


def describe(lead: str, plot: str) -> str:
    lead = re.sub(r" \([A-Z][\w.'’ -]{2,30}\)", "", lead)  # "(Reynolds)": the actor, after a character's name
    story = [s for s in sentences(lead)[1:] if STORY.search(s) and not re.search(r"box office|grossed|critic|budget|\$|sequel|award|written|adapt|novel|actor|actress|director|filming|remake|instal", s, re.I)]
    return shorten(story[:3], MAX_DESCRIPTION) if story and len(shorten(story[:3], MAX_DESCRIPTION)) > 80 else shorten(sentences(plot)[:3], MAX_DESCRIPTION)


def parse_cast(section: str, known) -> list:
    members = []
    for line in section.splitlines():
        m = re.match(r"^\s*([A-Z][^,:;()]{2,40}?)(?: \([^)]*\))? as (?:an? |the )?(.+)$", line)
        if not m:
            continue
        role = re.split(r"[:;(,]| – | - |(?<=[a-z]{3})\. ", m[2], maxsplit=1)[0].strip()
        role = role.rstrip(".") if not re.search(r"\b[A-Z]\w?\.$", role) else role
        if 0 < len(role) <= 60:
            members.append({"actor": m[1].strip(), "role": role})
    if len(members) < 3:
        members = [{"actor": name} for name in known]
    return members[:MAX_CAST]


def main():
    CACHE.mkdir(exist_ok=True)
    data = json.loads((WORK / "selected.json").read_text())
    new = [m for m in data["movies"] if not m["ours"]]
    facts = {}
    for i in range(0, len(new), 50):
        ids = [m["imdb"] for m in new[i:i + 50]]
        facts |= cached(f"wikidata-{i}", lambda: wikidata(ids))
        print(len(facts), "movies matched", flush=True)
    texts, urls = {}, [f["article"] for f in facts.values()]
    for i in range(0, len(urls), 50):
        texts |= cached(f"articles-{i}", lambda: article_texts(urls[i:i + 50]))
        print(len(texts), "articles", flush=True)

    movies, dropped, ids = [], [], {}
    for m in data["movies"]:
        if m["ours"]:
            ids[m["id"]] = m["ours"]
            continue
        fact = facts.get(m["imdb"])
        text = texts.get(fact["article"], "") if fact else ""
        parts = sections(text)
        plot = next((parts[k] for k in ("plot", "plot summary", "synopsis", "premise", "story") if parts.get(k)), "")
        if not fact or not fact["director"] or len(plot) < 400 or re.search(r"television|miniseries", sentences(text)[0], re.I):
            dropped.append(m["title"])
            continue
        title = re.sub(r" \((?:\d{4} )?(?:[A-Za-z]+ )?film\)$", "", urllib.parse.unquote(fact["article"].rsplit("/wiki/", 1)[1]).replace("_", " "))
        year = re.search(r"\b(?:is|was) an? (?:.{0,30}?)((?:19|20)\d\d)\b", parts[""][:600])
        cast_text = next((parts[k] for k in ("cast", "voice cast", "cast and characters") if parts.get(k)), "")
        key = {"title": title, "year": int(year[1]) if year else m["year"]}
        ids[m["id"]] = key
        movies.append({
            **key,
            "director": " and ".join(fact["director"][:3]),
            "genre": next((g for g in GENRES if g in m["genres"]), "Drama"),
            "description": describe(parts[""], plot),
            "plot": shorten(sentences(plot), MAX_PLOT),
            "cast": parse_cast(cast_text, fact["cast"]),
            "source": fact["article"],
        })
    keys = Counter((x["title"], x["year"]) for x in ids.values())
    assert max(keys.values()) == 1, [k for k, n in keys.items() if n > 1]
    index = {k: i for i, k in enumerate(keys)}

    # Half stars -> whole ones, rounded down: 3.5 is MovieLens' average, so it means "OK", not "liked".
    users = [[[index[ids[mid]["title"], ids[mid]["year"]], max(1, int(r)), at] for mid, r, at in rated if mid in ids]
             for rated in data["users"]]
    OUT.write_text(json.dumps({"movies": movies, "index": [list(k) for k in keys], "ratings": users}, ensure_ascii=False, indent=0) + "\n")
    print(len(movies), "movies,", len(users), "users,", sum(map(len, users)), "ratings,", OUT.stat().st_size // 1024, "KB")
    print("dropped:", dropped)
    print("no roles:", [x["title"] for x in movies if not any("role" in c for c in x["cast"])])
    print("year differs from MovieLens:", [(ids[m["id"]]["title"], m["year"], ids[m["id"]]["year"]) for m in data["movies"] if m["id"] in ids and ids[m["id"]]["year"] != m["year"]])
    print("genres:", Counter(x["genre"] for x in movies))


if __name__ == "__main__":
    main()
