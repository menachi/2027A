# RAG movie search

## Goal
Free-text search over the catalog ("a heist inside dreams") that returns an LLM answer grounded only in our movies, plus the ranked matches.

## Why a container
The dev MongoDB is Homebrew Community 8.2 (replica set `rs0`). `$vectorSearch` and search indexes need the `mongot` process. MongoDB builds mongot only for Linux, the docs require mongod and mongot to run together in containers on macOS, and self-managed Search needs mongod 8.3+. We run `mongodb/mongodb-atlas-local` (mongod + mongot in one image) on port 27018 next to the Homebrew DB, which stays the default for dev and tests.

## Design
- **Embeddings:** `nomic-embed-text` (768-dim) through Ollama `/api/embed`, with nomic's `search_document:` / `search_query:` prefixes. The movie text is title, year, director, genre, description, plot and the first 15 cast members.
- **Storage:** `movie.embedding` and `movie.embeddingHash` live on the movie document (`select: false`, stripped by `toJSON`). The hash covers the text version, the model and the text, so only changed movies are re-embedded.
- **Freshness:** create and update embed fire-and-forget, and PUT also clears the hash. Each search first embeds up to 20 movies with no hash, and `npm run embed` backfills everything.
- **Index:** `movie_embedding_index` (`vectorSearch`, cosine, 768 dimensions, filter fields `year` and `genre`). It is created at startup or by `npm run search:index`, and builds asynchronously.
- **Retrieval:** `$vectorSearch` with `numCandidates = 20 × limit`, then a `SEARCH_MIN_SCORE` cutoff.
- **Generation:** llama3.1:8b with a JSON schema `{ decisions: [{ movie, reason, fits }], answer }` in which every field is described. Field order is part of the design: the model decides per candidate (not shown to clients), then writes about the fitting ones only; the cited movies are those with `fits: true`. The evals (`evals/test_movie_search.py`) found the problems with the other orders. Movies are numbered blocks inside `<movies>` and the request sits inside `<request>`, with those tags stripped from the data. Cited numbers are mapped back to ids, and unknown numbers are dropped, so the model can't cite a movie we didn't retrieve.
- **Failure modes:** no mongot → 503 `SearchUnavailableError`. Ollama down → 503. Bad LLM output → 502. CRUD never fails because of embeddings.

## Evals
`evals/test_movie_search.py` (`npm run eval:search`): retrieval rank (MRR) on 16 labelled queries, off-topic queries that must return nothing, and answer cases with exact citation checks plus judge metrics (Faithfulness on the cited movies, Recommendation fit on all candidates). See `evals/README.md`.

## Tracing

To see what one search did (the query, the query embedding, the vector search and its hits, the exact LLM prompt and raw reply), searches can be traced with OpenTelemetry into a self-hosted Langfuse (`docker-compose.tracing.yml`), switched on per server run with `SEARCH_TRACE=true` (`npm run dev:trace`).

- **Why OTel + Langfuse:** standard instrumentation (spans with Langfuse's observation types: span, embedding, retriever, generation) and a ready-made LLM trace UI with chat-formatted prompts, token counts and a timeline, instead of a custom trace page. Traces live in Langfuse's own Postgres/ClickHouse, not in our MongoDB. Arize Phoenix (one container) was the lighter alternative; Langfuse was chosen for its UI, at the cost of six containers.
- **Hooks, not rewrites:** `generateJson` got an optional `onExchange` observer (called before validation, so bad replies are traced too); `vectorSearch.ts` exports `buildVectorSearchPipeline` so the trace shows the exact pipeline. When tracing is off no tracer provider is registered and the observation calls are no-ops.
- The response carries `traceId`/`traceUrl` only while tracing is on; the demo page links to it.

## Text search (keyword only)

`GET /movies/search/text` (`services/textSearch.service.ts`): the keyword half of the hybrid search on its own (same `$search` query and index, same LLM answer step), so the demo page can compare three approaches on one query: Text → RAG → Hybrid. Keyword search is precise on names and titles and blind to meaning ("Al Pacino" also matches Sgt. **Al** Powell in Die Hard; "a hacker learns that the world is a computer simulation" finds The Matrix, then 2001 and Harry Potter on single words), while RAG is the opposite.

## Hybrid search (keyword + vector)

A second, independent search (`GET /movies/search/hybrid`, `services/hybridSearch.service.ts`) kept next to the RAG search for comparison. Growing the catalog from 12 to 101 movies showed the limit of one embedding per movie: a long plot blurs into its theme ("crime in LA"), and names barely move the vector, so Heat fell to #5 for its own plot and #3 for "Al Pacino and Robert De Niro".

- **Keyword side:** Atlas Search `$search` on the `movie_text_index` index (`search/textIndex.ts`, created at startup or by `npm run search:index`), served by the same mongot. A `compound.should` query boosts title (×3) and people (director, cast ×2) over prose (description, plot, roles, genre); year/genre are `equals` filters. Two custom analyzers drop a long stop-word list (Lucene's English list keeps "how", "do", "I", so "how do I bake bread" matched half the catalog) plus domain words ("movie", "film"); prose is also stemmed.
- **Fusion:** Reciprocal Rank Fusion (`search/rankFusion.ts`), `Σ weight / (60 + rank)`, equal weights. It uses ranks only, because cosine scores (0..1) and BM25 scores (unbounded) can't be compared. Each list contributes `max(limit × 4, 20)` candidates; vector hits under `SEARCH_MIN_SCORE` are dropped first (same gate as RAG); the fused top `limit` go to the same LLM prompt.
- Each result reports its `vector` and `text` rank/score, and the response carries the `fusion` settings, so the demo page can show why a movie ranked where it did.
- **Tracing:** trace `movie-hybrid-search`: `catch-up-embeddings` → (`query-embedding` → `vector-search`) in parallel with `text-search` → `rank-fusion` (both ranked lists in, fused list with ranks out) → `llm-answer`. The trace helpers are shared with the RAG search (`services/searchTrace.ts`).
- **Measured on the seed catalog (retrieval only):** Heat #5 → #1 for the detective query, Parasite #2 → #1 for the con-family query, Spirited Away stays #1 for "Hayao Miyazaki". The cost: keyword matches on common words bring in weaker candidates (e.g. The Sound of Music for "a poor family … rich household"), which the LLM step then has to reject. Off-topic queries still depend on the shared `SEARCH_MIN_SCORE`.

## Known limitations
- The RAG search is purely semantic: an exact title or actor-name lookup can rank below thematically similar movies (the hybrid search above addresses this).
- With 101 movies, gibberish ("asdkjh qwe zzz") now scores just above `SEARCH_MIN_SCORE` (0.77 vs 0.76) in both searches; the threshold was tuned on 12 movies.
- `SEARCH_MIN_SCORE` is a global threshold and needs tuning per embedding model.
- The 8B model still sometimes stretches a non-fitting candidate into a match ("The Matrix is about a father and daughter"); the evals flag it.
- Prompt injection in movie text is reduced, not prevented. The output is display-only.
