# "What should I watch tonight?"

## Goal
Recommend up to 3 unseen movies from our catalog for a free-text request ("Like Inception, but lighter, recent, and new to me."), using a viewing diary for what the user has seen and likes. The same task is implemented three times, with and without an agent, so the lecture's trade-off can be measured on one system.

## Viewing diary
- `WatchEntry` `{ user, movie, watchedAt, rating? 1-5, note? }`, one per user and movie. Routes: `GET /watch-history`, `PUT` / `DELETE /watch-history/:movieId`. Private: the user always comes from the access token.
- The history the agent reads merges the diary with the user's own reviews (a review means the movie was seen); the diary wins when both exist.
- `buildTasteProfile` turns it into liked / disliked genres, directors and movies (4-5 = liked, 1-2 = disliked). It is plain code, no LLM. Genre averages are shrunk towards the user's mean, so one 5-star movie doesn't outrank five 4.5s.

## The tools
Four read-only tools, one job each, shared by all three implementations (`src/agent/tools.ts`, one file each in `src/agent/tools/`):

| Tool | Wraps | Job |
|---|---|---|
| `search_movies(query, k?)` | hybrid search (lectures 5-6) | find candidates by theme, mood, similarity |
| `filter_movies(genre?, year_min?, year_max?, min_rating?)` | movie metadata, ratings | exact limits |
| `summarize_reviews(movie, focus?)` | review summary (lecture 3) | does one candidate have the mood? |
| `get_watch_history()` | diary + reviews (new) | what was seen, what is liked |

A bad argument returns a message the model can act on, not a stack trace. The user's id is never an argument, so the model can't ask for somebody else's history.

## The three implementations

| | Workflow | ReAct | Plan-and-Execute |
|---|---|---|---|
| File | `src/agent/workflow.ts` | `react.ts` | `plan.ts` |
| Who decides the next step | the code | the model, before every step | the model, once, in advance |
| Model calls before the answer | 1 | one per step | 1, plus 1 per replan (at most 2) |
| When a step returns too little | nothing tries again | the model reads it and changes course | replan on a surprise (error, no candidates, too few) |

They share the state (`state.ts`), the recorder (`run.ts`) and the final step (`answer.ts`), so only the control flow differs.

- **State vs. history:** the message history is text for the model; `TonightState` is what the code relies on (found, seen, filter, review checks). Candidates and rejected movies are derived from it.
- **The answer:** the model scores numbered candidates (request fit, taste fit), the code picks. It can't recommend a movie that isn't in the catalog, or one that was seen: if the strategy never read the history, `seen-movies-guard` does, and records that it had to.
- **An empty request** means "by my taste alone". The model reads the open request "Something I'd like tonight", the workflow skips the step that extracts settings, and the code counts only the taste score. With no rated movies the message says the picks are general.
- **Limits live in code:** 8 steps, 60,000 tokens, 180 s; a repeated call is refused, a third one ends the run. Recovery advice lives in the prompt.
- **Untrusted text:** the request, plots and reviews are data. The tools are read-only and the answer is picked by number, so an injected review can at most affect scores.

## Following a run
Every model call, tool call and code check is recorded once by `TonightRun` and shown in three places: the API response (and `AgentRun`, `GET /agent/runs/:id`), the demo page (the path, and a table of the tools with how often each implementation used them), and Langfuse (`npm run dev:trace`; trace `tonight-<strategy>`, root of type chain for the workflow and agent for the other two).

## Evals
`npm run eval:agent` (`evals/test_tonight_agent.py`): five requests against all three, repeated, judged on the path and not only on the answer. See `evals/README.md`.

## Decisions
- **Model:** `qwen2.5` (7B) through Ollama, because it supports tool calling; `llama3.1:8b` stays the default for the older features.
- **`reason` argument:** small models return tool calls without text, so ReAct's reasoning is asked for as an argument of every tool and removed before the call.
- **Written by hand, no framework:** the loop is the lecture's subject.
- **One run at a time per user** (429): one local model.
