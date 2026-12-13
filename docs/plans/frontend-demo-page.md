# Plan: Lightweight demo frontend for the Movie Reviews API

## Goal
A simple page that shows the backend working end to end: auth, movies, reviews and the LLM summary. It is for demos and manual testing, not a production UI.

## Recommended approach
**Plain HTML + vanilla JS + one CSS file, served by the existing Express app.**
- No framework, bundler or build step, and no new npm dependencies.
- **Same origin as the API**, so no CORS setup is needed.
- Served at **`/app`**, so the existing `GET /` hello route and its e2e test stay untouched.

### Files
```
public/
  index.html   page layout (sections below)
  app.js       API client + rendering (~300 lines, ES module, no deps)
  style.css    small hand-written stylesheet (no CDN, so it works offline)
```
- `src/app.ts`: add `app.use("/app", express.static(path.join(__dirname, "..", "public")))`. The path works both from `src/` (tsx, ts-jest) and from `dist/` (`npm start`), because both are one level below the project root.
- `public/` lives outside `src/`, so `tsc` ignores it and there is nothing to build.

## Page layout (single page, sections)

```
┌───────────────────────────────────────────────────────────────┐
│ 🎬 Movie Reviews API demo        [Swagger docs ↗]  alice ⏻   │  header: user + logout
├───────────────────────────────────────────────────────────────┤
│ Auth:  email [____] password [____] name [____]               │  hidden when logged in
│        [Login] [Register]                                     │
├──────────────────────────┬────────────────────────────────────┤
│ Movies  year:[____][🔍]  │ Inception (2010) · Nolan · Sci-Fi  │
│  ▸ Inception (2010)      │ [Edit] [Delete]                    │
│  ▸ Heat (1995)           │────────────────────────────────────│
│  ▸ Interstellar (2014)   │ ✨ AI summary  [Summarize] [↻]     │
│                          │  ★ 3.8 avg · 5 reviews · cached    │
│ + New movie              │  "Reviewers praise the visuals…"   │
│  title [___] year [__]   │  👍 visuals · score  👎 too long   │
│  director [__] genre [_] │────────────────────────────────────│
│  [Create]                │ Reviews (5)        ‹ 1 2 ›         │
│                          │  ★★★★★ ann: Mind-bending…          │
│                          │  ★★★☆☆ ben: Drags a bit… [✎][🗑]   │
│                          │ Your review: ★[1-5] [text…] [Post] │
├──────────────────────────┴────────────────────────────────────┤
│ API log  ▾   POST /auth/login 200 42ms                        │  collapsible
│              GET /movies/…/reviews/summary 200 9312ms         │
└───────────────────────────────────────────────────────────────┘
```

### Features mapped to the API
| UI | Endpoint(s) | Notes |
|---|---|---|
| Login / Register / Logout | `/auth/login`, `/auth/register`, `/auth/logout` | Register sends optional `displayName` |
| Header "logged in as" | `GET /auth/me` | Run on page load to restore the session |
| Movie list + year filter | `GET /movies?year=` | Public; works logged out |
| Create / edit / delete movie | `POST/PUT/DELETE /movies/:id` | Buttons hidden when logged out. PUT is a full replacement, so the edit form is pre-filled |
| Reviews list + pagination | `GET /movies/:id/reviews?page&limit` | Shows `author.displayName` |
| Post / edit / delete review | `POST/PUT/DELETE …/reviews/:reviewId` | Edit/delete only on your own reviews (author `_id` = `/auth/me` id). The 403/409 messages are shown |
| AI summary | `GET …/reviews/summary[?refresh=true]` | Spinner with a running elapsed-time counter ("Summarizing… 6s"), button disabled while running, badges for `cached`, `model` and `generatedAt` |
| API log | every request | Method, path, status, duration. Makes "the backend working" visible, e.g. the summary's 9 s → 17 ms cache effect |
| Swagger link | `/api-docs` | |

## Important implementation details
1. **Safe rendering (XSS):** review text, movie fields, display names and **LLM output** are untrusted. Render them with `textContent` or `createElement`, **never `innerHTML`** with data.
2. **Token handling:** keep the access token in memory and the refresh token in `localStorage`, so a reload restores the session via `/auth/refresh`. That is acceptable for a demo; in production the refresh token would go in an httpOnly cookie.
3. **One refresh at a time:** on a 401, call `/auth/refresh` once and retry the original request once. All concurrent 401s must **share one refresh promise**, because the backend's reuse detection revokes **every session** if the same refresh token is used twice. Two parallel refreshes would log the user out.
4. **Errors:** a toast shows `status + body.error`, so the 503 ("Cannot reach Ollama…", "run: ollama pull …"), 502, 403 and 409 messages are visible as they are.
5. **Slow summary:** a non-blocking spinner, so the rest of the page stays usable. The refresh (↻) button shows a hint that it is ignored during the 5-minute cooldown (`cached:true` comes back).
6. **No state library:** a tiny `state` object (`user`, `selectedMovie`, `reviewsPage`) plus `render*()` functions that rebuild one section at a time.

## Tests & verification
- E2E `tests/e2e/frontend.e2e.test.ts`: `GET /app/` → 200 HTML containing the page title; `GET /app/app.js` → 200 JavaScript; `GET /` still returns the hello text.
- Manual walkthrough with `npm run dev`, then open `http://localhost:3000/app/`:
  1. Browse movies logged out: write buttons are hidden.
  2. Register 2 users in two browser profiles and add reviews from both.
  3. Try to edit the other user's review: the button is hidden (the API would return 403 anyway).
  4. Summarize: spinner ~5–15 s, then repeat to see the instant `cached` result and the API log timings.
  5. Edit a review and summarize again: the summary regenerates.
  6. Quit Ollama and refresh after the cooldown: the 503 toast shows.
  7. Post a review containing `<img src=x onerror=alert(1)>`: it must render as plain text.
- Optional: drive the walkthrough with the Chrome browser tool and record a GIF for the class.

## Out of scope (possible later additions)
- A framework (React/Vue) or bundler.
- Styling libraries from a CDN.
- Movie pagination (the API returns all movies).
- Server-side rendering.
