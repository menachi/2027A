# Movie night for a group (lecture 8, multi-agent)

## Goal
Find one movie for 2-4 people that nobody has seen and everybody will like, write an invite, and send it only after the organizer's OK. The same task in four approaches, so "one agent or a team?" can be measured on one system. Built with LangGraph.

## The four approaches (`src/movieNight/approaches/`)

| | `single` | `sequential` | `supervisor-code` (A) | `supervisor-llm` (B) |
|---|---|---|---|---|
| Who decides the next step | the model, before every step | the code, a fixed order | an if/else, after every agent | the model, among the moves the code allows |
| Can go back after a failed evaluation | the model may try again | no | yes | yes |
| Context | one, with everybody's history | one per agent | one per agent | one per agent |

The other patterns of the lecture are inside: the taste agents run in **parallel** (one per person), and candidates ⇄ evaluator is an **evaluator-optimizer** loop. A router and a hierarchical team are left out: this task has one kind of request, and too few agents for two levels.

A and B are the same graph (`supervisorGraph.ts`). Only the function that decides is different.

## The agents (`src/movieNight/agents/`)

| Agent | Tools | Sees | Returns |
|---|---|---|---|
| taste, one per person | `get_watch_history` | one person's history | a short brief |
| candidates | `search_movies`, `filter_movies`, `summarize_reviews` | briefs, request, feedback | movies |
| evaluator | none | picks, briefs | a score and a reason per person, feedback |
| supervisor | none | briefs, titles, verdict | who works next |
| invite | `send_invite` | the final pick, names | the invite |

The tools are lecture 7's. `filter_movies` also accepts `max_minutes` here, and movies have a `runtime` (minutes).

## Rules that code keeps, not the model
- **Seen movies:** dropped right after the candidates agent (`filterUnseen`). **The length limit:** checked first by the evaluator (`isShortEnough`), whose feedback sends the search back. In `single` both are checked inside `send_invite`, and the model reads the error.
- **The choice:** the evaluator scores each movie 1-5 per person; the code picks the movie whose least happy person is happiest (`bestForEveryone`). Under 3 for anybody is a fail.
- **The moves:** the model supervisor chooses only among `allowedMoves`. New picks reset the verdict, so an unjudged movie can't reach the invite.
- **Limits** (`limits.ts`, `NIGHT_*` in `config.ts`): 7 supervisor rounds, 12 steps for an agent that chooses its tools (`single`, candidates), 100,000 tokens, 5 minutes.
- **The write:** `send_invite` runs only after `interrupt()` returned the user's yes. One invite per run (a unique index), so a repeated resume can't send twice.

## Pausing for the user's OK
`interrupt()` pauses the graph and `MongoDBSaver` keeps its state, so the answer can come in another request, even after a restart. LangGraph re-runs the interrupted node **from its first line** on resume, so writing the invite and asking about it are two nodes. In one node, the model would write a second text after the user approved the first. `POST /runs/:id/answer` first moves the run to `answering` atomically, so two clicks give one answer (the second gets 409).

## Privacy
Only the taste agent reads a history, and the others get its brief. In the API response the output of `get_watch_history` is hidden from the organizer too. Known limits of the demo: any user can pick any other user by public name and read the brief of their taste, there is no consent step, and Langfuse (the developer's tool) shows the histories.

## API
`GET /movie-night` (approaches, agents, limits), `POST /movie-night { approach, friendIds, request?, maxMinutes? }`, `POST /movie-night/runs/:id/answer { answer: "yes" | "no" }`, `GET /movie-night/runs`, `/runs/:id`, `/people?q=`, `/invites`. "Sending" creates an invite inside the app; no email leaves it.

## Following a run
The demo page shows the path grouped by agent, and a table of what each agent cost. In Langfuse a run is one trace (`movie-night-<approach>`) with a span per agent; the answer is a second trace in the same session (the run's id).

## Evals
`npm run eval:night`: 4 requests × 4 approaches × k runs, exact rules only. See `evals/README.md`.

Results of Dec 26, 2026 (`qwen2.5`, 2 runs per request, 8 per approach):

| | Runs with a valid movie | All rules passed | Model calls | Tokens | Seconds |
|---|---|---|---|---|---|
| single | 1 of 8 | 1 of 8 | 8 | 24,900 | 29 |
| sequential | 7 of 8 | 7 of 8 | 9 | 13,300 | 33 |
| supervisor-code | 8 of 8 | 7 of 8 | 9 | 13,900 | 33 |
| supervisor-llm | 8 of 8 | 8 of 8 | 12 | 15,200 | 32 |

A small sample on one small model: 7 or 8 of 8 is the same result. `supervisor-llm` was measured after its prompt was fixed (below).

- `single` spends a step on every history, then runs out of its 8 steps or answers in text instead of calling `send_invite`.
- `sequential` failed once: `filter_movies` was called again without the length, every pick was too long, and a chain can't go back.
- The missed rule of `supervisor-code`: a brief said "Nothing special" about a person whose notes complain of violence.

## Learned from the runs
- **The supervisor's prompt.** With a JSON state and `verdict: "none"`, the model often sent unjudged movies back to candidates until the round limit. One plain sentence on where the work stands, as the last line, fixed it (18 of 18 routing calls, twice). Its reasons can still be wrong.
- **Notes give titles away.** Review texts name the movie, and the titles reached a brief. The code now replaces them (`withoutTitles`).
- **The single agent's prompt** didn't say that a text answer reaches nobody. It says so now, and the agent still mostly fails.
