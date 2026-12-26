"""
Adds each seed movie's length in minutes, from Wikidata (CC0): movie night needs it for "under 2 hours".

Reads the Wikipedia article (`source`) of every movie in the seed data and writes
scripts/seed-catalog/runtimes.json: article URL -> minutes. Takes about 20 seconds.
"""

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / "scripts/seed-catalog"
OUT = CATALOG / "runtimes.json"
AGENT = {"User-Agent": "movie-reviews-class-project/1.0 (python-urllib)"}
WIKI = "https://en.wikipedia.org/wiki/"

# Wikidata's ids for the property "duration" and for its units.
DURATION = "P2047"
UNIT_IN_MINUTES = {"Q7727": 1, "Q11574": 1 / 60}


def main():
    articles = {title_of(url): url for url in seed_articles()}
    runtimes = {}
    for batch in batches(list(articles), 50):  # the API's limit per request
        for title, minutes in durations(batch).items():
            runtimes[articles[title]] = minutes

    # Wikidata doesn't know an article that was renamed since: ask Wikipedia for its new title.
    not_found = [title for title, url in articles.items() if url not in runtimes]
    new_titles = follow_redirects(not_found)
    found = durations(new_titles.values())
    for title in not_found:
        if new_titles[title] in found:
            runtimes[articles[title]] = found[new_titles[title]]

    OUT.write_text(json.dumps(runtimes, indent=1, ensure_ascii=False, sort_keys=True) + "\n")
    missing = sorted(url for url in articles.values() if url not in runtimes)
    print(f"{len(runtimes)} of {len(articles)} movies have a length. Missing: {missing}")


def seed_articles():
    """The article URLs in the seed files: written out, or as wiki("Name") in the .ts catalogs."""
    data = json.loads((CATALOG / "movielens-data.json").read_text())
    urls = [movie["source"] for movie in data["movies"]]
    for file in [ROOT / "scripts/seed-data.ts", *CATALOG.glob("*.ts")]:
        text = file.read_text()
        urls += re.findall(r'source:\s*"(https://en\.wikipedia[^"]+)"', text)
        urls += [WIKI + name for name in re.findall(r'wiki\("([^"]+)"\)', text)]
    return urls


def follow_redirects(titles):
    """title -> the title its article has today."""
    query = fetch("https://en.wikipedia.org/w/api.php", action="query", redirects=1, titles="|".join(titles))["query"]
    renamed = {item["from"]: item["to"] for item in query.get("redirects", [])}
    return {title: renamed.get(title, title) for title in titles}


def durations(titles):
    """title -> minutes, only for the titles that have a length."""
    entities = fetch("https://www.wikidata.org/w/api.php", action="wbgetentities", sites="enwiki", titles="|".join(titles),
                     props="claims|sitelinks", sitefilter="enwiki")["entities"]
    result = {}
    for entity in entities.values():
        if "sitelinks" not in entity:
            continue
        minutes = best_duration(entity["claims"].get(DURATION, []))
        if minutes:
            result[entity["sitelinks"]["enwiki"]["title"]] = minutes
    return result


def best_duration(claims):
    """Some movies list several cuts: Wikidata's preferred one, else the first (the theatrical one)."""
    usable = [claim for claim in claims if claim["rank"] != "deprecated" and "datavalue" in claim["mainsnak"]]
    usable.sort(key=lambda claim: claim["rank"] != "preferred")
    for claim in usable:
        value = claim["mainsnak"]["datavalue"]["value"]
        factor = UNIT_IN_MINUTES.get(value["unit"].rsplit("/", 1)[-1])
        if factor:
            return round(float(value["amount"]) * factor)
    return None


def fetch(url, **params):
    """One polite request: a short pause before each, and a longer one when the server asks for it (429)."""
    request = urllib.request.Request(f"{url}?{urllib.parse.urlencode({**params, 'format': 'json'})}", headers=AGENT)
    for pause in (0.7, 15, 30):
        time.sleep(pause)
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            if error.code != 429:
                raise
    raise RuntimeError(f"Too many requests: {url}")


def title_of(url):
    return urllib.parse.unquote(url.removeprefix(WIKI)).replace("_", " ")


def batches(items, size):
    return [items[i:i + size] for i in range(0, len(items), size)]


if __name__ == "__main__":
    main()
