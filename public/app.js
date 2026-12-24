// Movie Reviews API demo: vanilla JS, no build step, served by Express at /app.
//
// Safety rule: everything that comes from the API (movies, reviews, names and the LLM's
// output) is untrusted. It is rendered only through h(), which creates text nodes, and
// never through innerHTML.

const REFRESH_KEY = "movieReviews.refreshToken";
const REVIEWS_PER_PAGE = 5;
const MAX_LOG_ENTRIES = 100;

const state = {
  accessToken: null, // kept in memory only
  user: null,
  movies: [],
  yearFilter: "",
  selectedId: null,
  editingMovie: false,
  confirmDeleteMovie: false,
  reviews: { items: [], total: 0, page: 1, limit: REVIEWS_PER_PAGE },
  editingReviewId: null,
  confirmDeleteReviewId: null,
  summary: null, // last summary of the selected movie
  summaryStale: false, // reviews changed since that summary was shown
  summarizing: null, // { movieId, startedAt } while a summary request is running
  search: null, // last /movies/search result
  searching: null, // { startedAt, answer } while a search request is running
  text: null, // last /movies/search/text result
  textSearching: null, // { startedAt, answer } while a text search request is running
  hybrid: null, // last /movies/search/hybrid result
  hybridSearching: null, // { startedAt, answer } while a hybrid search request is running
  log: [],
};

const $ = (selector) => document.querySelector(selector);

// ---------- DOM helper ----------

/** Creates an element. String children become text nodes, so data is never parsed as HTML. */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on")) el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === "class") el.className = value;
    else el.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of children.flat()) {
    if (child === undefined || child === null || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

const stars = (rating) => "★".repeat(rating) + "☆".repeat(5 - rating);
const formatDate = (value) => new Date(value).toLocaleString();

// ---------- toasts & API log ----------

function toast(message, type = "error") {
  const el = h("div", { class: `toast toast-${type}`, role: "status" }, message);
  $("#toasts").append(el);
  setTimeout(() => el.remove(), type === "error" ? 8000 : 5000);
}

function logRequest(method, path, status, ms) {
  state.log.unshift({ at: new Date(), method, path, status, ms: Math.round(ms) });
  state.log.length = Math.min(state.log.length, MAX_LOG_ENTRIES);
  renderLog();
}

function renderLog() {
  $("#log-count").textContent = String(state.log.length);
  $("#log-list").replaceChildren(
    ...state.log.map((entry) =>
      h(
        "li",
        {},
        h("span", { class: "muted" }, entry.at.toLocaleTimeString()),
        h("span", { class: "method" }, entry.method),
        h("span", { class: "path" }, entry.path),
        h(
          "span",
          { class: `status ${typeof entry.status === "number" && entry.status < 400 ? "ok" : "bad"}` },
          entry.status
        ),
        h("span", { class: "ms" }, `${entry.ms} ms`)
      )
    )
  );
}

// ---------- API client ----------

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** One HTTP request. Logs it; never throws for HTTP errors (only for network failures). */
async function send(method, path, body) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (state.accessToken) headers.Authorization = `Bearer ${state.accessToken}`;

  const started = performance.now();
  let res;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    logRequest(method, path, "ERR", performance.now() - started);
    throw new ApiError(0, "Network error: is the server running?");
  }
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  logRequest(method, path, res.status, performance.now() - started);
  return { status: res.status, ok: res.ok, data };
}

let refreshPromise = null;

/**
 * Gets a new token pair with the stored refresh token. Single flight: the API revokes ALL of
 * the user's sessions if a refresh token is used twice, so concurrent 401s must share one call.
 */
function refreshSession() {
  refreshPromise ??= (async () => {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (!refreshToken) return false;
    const res = await send("POST", "/auth/refresh", { refreshToken });
    if (res.ok) {
      setTokens(res.data);
      return true;
    }
    clearSession();
    return false;
  })().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

/** Request + JSON result. On 401 refreshes the access token once and retries. Throws ApiError. */
async function api(method, path, body) {
  let res = await send(method, path, body);
  if (res.status === 401 && !path.startsWith("/auth/") && localStorage.getItem(REFRESH_KEY)) {
    if (!(await refreshSession())) {
      throw new ApiError(401, "Your session expired. Please log in again.");
    }
    res = await send(method, path, body);
  }
  if (!res.ok) {
    const message = res.data && typeof res.data === "object" && res.data.error;
    throw new ApiError(res.status, message || `HTTP ${res.status}`);
  }
  return res.data;
}

/** Wraps an event handler: prevents form submission and shows errors as toasts. */
const run = (fn) => async (event) => {
  event?.preventDefault?.();
  try {
    await fn(event);
  } catch (err) {
    toast(err instanceof ApiError ? `${err.status || ""} ${err.message}`.trim() : String(err));
    if (!(err instanceof ApiError)) console.error(err);
  }
};

// ---------- session ----------

function setTokens({ accessToken, refreshToken }) {
  state.accessToken = accessToken;
  localStorage.setItem(REFRESH_KEY, refreshToken);
}

function clearSession() {
  state.accessToken = null;
  state.user = null;
  state.editingMovie = false;
  state.editingReviewId = null;
  state.search = null;
  state.text = null;
  state.hybrid = null;
  localStorage.removeItem(REFRESH_KEY);
  renderAll();
}

const handleAuth = run(async (event) => {
  const form = event.target;
  const action = event.submitter?.value || "login";
  const fields = Object.fromEntries(new FormData(form));
  const body = { email: fields.email, password: fields.password };
  if (action === "register" && fields.displayName.trim()) body.displayName = fields.displayName.trim();

  const data = await api("POST", action === "register" ? "/auth/register" : "/auth/login", body);
  setTokens(data);
  state.user = data.user;
  form.reset();
  toast(action === "register" ? "Registered and logged in." : "Logged in.", "success");
  renderAll();
});

const handleLogout = run(async () => {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  // Revoke the refresh token on the server; log out locally even if that fails.
  if (refreshToken) await send("POST", "/auth/logout", { refreshToken }).catch(() => {});
  clearSession();
  toast("Logged out.", "info");
});

// ---------- movies ----------

/** Form values -> movie body. Empty fields are left out (PUT then removes them). */
function movieFromForm(form) {
  const fields = Object.fromEntries(new FormData(form));
  const movie = {};
  for (const key of ["title", "director", "genre", "description", "plot"]) {
    if (fields[key]?.trim()) movie[key] = fields[key].trim();
  }
  if (fields.year) movie.year = Number(fields.year);
  const cast = parseCast(fields.cast ?? "");
  if (cast.length > 0) movie.cast = cast;
  return movie;
}

/** "Actor as Character" per line <-> [{ actor, role }]. */
function parseCast(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(" as ");
      return at === -1 ? { actor: line } : { actor: line.slice(0, at).trim(), role: line.slice(at + 4).trim() };
    });
}
const castToText = (cast = []) => cast.map((c) => (c.role ? `${c.actor} as ${c.role}` : c.actor)).join("\n");

const selectedMovie = () => state.movies.find((m) => m._id === state.selectedId) || null;

async function loadMovies() {
  const query = state.yearFilter ? `?year=${encodeURIComponent(state.yearFilter)}` : "";
  state.movies = await api("GET", `/movies${query}`);
  if (!selectedMovie()) state.selectedId = null;
  renderMovies();
  renderDetail();
}

function selectMovie(id) {
  state.selectedId = id;
  state.editingMovie = false;
  state.confirmDeleteMovie = false;
  state.editingReviewId = null;
  state.confirmDeleteReviewId = null;
  state.summary = null;
  state.summaryStale = false;
  state.reviews = { items: [], total: 0, page: 1, limit: REVIEWS_PER_PAGE };
  renderMovies();
  renderDetail();
  run(() => loadReviews(1))();
}

const handleFilter = run(async (event) => {
  state.yearFilter = new FormData(event.target).get("year");
  await loadMovies();
});

const handleClearFilter = run(async () => {
  $("#filter-form").reset();
  state.yearFilter = "";
  await loadMovies();
});

const handleCreateMovie = run(async (event) => {
  const movie = await api("POST", "/movies", movieFromForm(event.target));
  event.target.reset();
  toast(`Created "${movie.title}".`, "success");
  await loadMovies();
  selectMovie(movie._id);
});

const handleUpdateMovie = run(async (event) => {
  const movie = await api("PUT", `/movies/${state.selectedId}`, movieFromForm(event.target));
  state.editingMovie = false;
  toast(`Saved "${movie.title}".`, "success");
  await loadMovies();
});

const handleDeleteMovie = run(async () => {
  // Two-step confirm instead of window.confirm(), which blocks the page.
  if (!state.confirmDeleteMovie) {
    state.confirmDeleteMovie = true;
    renderMovieInfo();
    return;
  }
  const { title } = selectedMovie();
  await api("DELETE", `/movies/${state.selectedId}`);
  state.selectedId = null;
  toast(`Deleted "${title}" with its reviews.`, "success");
  await loadMovies();
});

// ---------- reviews ----------

async function loadReviews(page = state.reviews.page) {
  const movieId = state.selectedId;
  if (!movieId) return;
  const data = await api(
    "GET",
    `/movies/${movieId}/reviews?page=${page}&limit=${REVIEWS_PER_PAGE}`
  );
  if (state.selectedId !== movieId) return; // the user picked another movie meanwhile
  const lastPage = Math.max(1, Math.ceil(data.total / data.limit));
  if (data.items.length === 0 && page > lastPage) return loadReviews(lastPage);
  state.reviews = data;
  renderReviews();
}

// After any review change the cached summary is out of date (the API will regenerate it).
async function afterReviewChange(message) {
  toast(message, "success");
  if (state.summary) state.summaryStale = true;
  await loadReviews();
  renderSummary();
}

const handleCreateReview = run(async (event) => {
  const fields = Object.fromEntries(new FormData(event.target));
  await api("POST", `/movies/${state.selectedId}/reviews`, {
    rating: Number(fields.rating),
    text: fields.text,
  });
  event.target.reset();
  state.reviews.page = 1;
  await afterReviewChange("Review posted.");
});

const handleUpdateReview = (reviewId) =>
  run(async (event) => {
    const fields = Object.fromEntries(new FormData(event.target));
    await api("PUT", `/movies/${state.selectedId}/reviews/${reviewId}`, {
      rating: Number(fields.rating),
      text: fields.text,
    });
    state.editingReviewId = null;
    await afterReviewChange("Review updated.");
  });

const handleDeleteReview = (reviewId) =>
  run(async () => {
    if (state.confirmDeleteReviewId !== reviewId) {
      state.confirmDeleteReviewId = reviewId;
      renderReviews();
      return;
    }
    await api("DELETE", `/movies/${state.selectedId}/reviews/${reviewId}`);
    state.confirmDeleteReviewId = null;
    await afterReviewChange("Review deleted.");
  });

// ---------- summary ----------

const handleSummarize = (refresh) =>
  run(async () => {
    const movieId = state.selectedId;
    state.summarizing = { movieId, startedAt: Date.now() };
    renderSummary();
    const timer = setInterval(updateSummaryTimer, 250);
    try {
      const data = await api(
        "GET",
        `/movies/${movieId}/reviews/summary${refresh ? "?refresh=true" : ""}`
      );
      if (state.selectedId === movieId) {
        state.summary = data;
        state.summaryStale = false;
        if (refresh && data.cached) {
          toast("Refresh is ignored for 5 minutes after a summary is generated, so the cached one was returned.", "info");
        }
      }
    } finally {
      clearInterval(timer);
      state.summarizing = null;
      renderSummary();
    }
  });

function updateSummaryTimer() {
  const el = $("#summary-timer");
  if (el && state.summarizing) {
    const seconds = ((Date.now() - state.summarizing.startedAt) / 1000).toFixed(0);
    el.textContent = `Summarizing with the local LLM… ${seconds}s`;
  }
}

// ---------- search (RAG) ----------

const handleSearch = run(async (event) => {
  const form = new FormData(event.target);
  const q = String(form.get("q")).trim();
  const answer = form.get("answer") === "on";
  state.searching = { startedAt: Date.now(), answer };
  renderSearch();
  const timer = setInterval(updateSearchTimer, 250);
  try {
    const params = new URLSearchParams({ q });
    if (!answer) params.set("answer", "false");
    state.search = await api("GET", `/movies/search?${params}`);
  } finally {
    clearInterval(timer);
    state.searching = null;
    renderSearch();
  }
});

function updateSearchTimer() {
  const el = $("#search-timer");
  if (el && state.searching) {
    const seconds = ((Date.now() - state.searching.startedAt) / 1000).toFixed(0);
    el.textContent = `${state.searching.answer ? "Searching and asking the local LLM" : "Searching"}… ${seconds}s`;
  }
}

// ---------- text search (keyword / BM25 only) ----------

const handleTextSearch = run(async (event) => {
  const form = new FormData(event.target);
  const q = String(form.get("q")).trim();
  const answer = form.get("answer") === "on";
  state.textSearching = { startedAt: Date.now(), answer };
  renderTextSearch();
  const timer = setInterval(updateTextTimer, 250);
  try {
    const params = new URLSearchParams({ q });
    if (!answer) params.set("answer", "false");
    state.text = await api("GET", `/movies/search/text?${params}`);
  } finally {
    clearInterval(timer);
    state.textSearching = null;
    renderTextSearch();
  }
});

function updateTextTimer() {
  const el = $("#text-timer");
  if (el && state.textSearching) {
    const seconds = ((Date.now() - state.textSearching.startedAt) / 1000).toFixed(0);
    el.textContent = `${state.textSearching.answer ? "Searching and asking the local LLM" : "Searching"}… ${seconds}s`;
  }
}

// ---------- hybrid search (keyword + vector, rank fusion) ----------

const handleHybridSearch = run(async (event) => {
  const form = new FormData(event.target);
  const q = String(form.get("q")).trim();
  const answer = form.get("answer") === "on";
  state.hybridSearching = { startedAt: Date.now(), answer };
  renderHybrid();
  const timer = setInterval(updateHybridTimer, 250);
  try {
    const params = new URLSearchParams({ q });
    if (!answer) params.set("answer", "false");
    state.hybrid = await api("GET", `/movies/search/hybrid?${params}`);
  } finally {
    clearInterval(timer);
    state.hybridSearching = null;
    renderHybrid();
  }
});

function updateHybridTimer() {
  const el = $("#hybrid-timer");
  if (el && state.hybridSearching) {
    const seconds = ((Date.now() - state.hybridSearching.startedAt) / 1000).toFixed(0);
    el.textContent = `${state.hybridSearching.answer ? "Searching and asking the local LLM" : "Searching"}… ${seconds}s`;
  }
}

// A search hit may be hidden by the year filter: clear it so the movie can be selected.
const openSearchHit = (id) =>
  run(async () => {
    if (!state.movies.some((m) => m._id === id)) {
      $("#filter-form").reset();
      state.yearFilter = "";
      await loadMovies();
    }
    selectMovie(id);
    $("#detail").scrollIntoView({ behavior: "smooth" });
  });

// ---------- rendering ----------

/** replaceChildren without the optional parts: DOM's replaceChildren turns null into the text "null". */
const fill = (el, ...nodes) => el.replaceChildren(...nodes.filter((node) => node != null));

function renderAll() {
  renderUser();
  renderTextSearch();
  renderSearch();
  renderHybrid();
  renderMovies();
  renderDetail();
  renderLog();
}

function renderUser() {
  const user = state.user;
  $("#user-area").replaceChildren(
    ...(user
      ? [
          h("span", { class: "who" }, "👤 ", user.displayName || user.email),
          h("button", { type: "button", class: "link", onclick: handleLogout }, "Log out"),
        ]
      : [h("span", { class: "muted" }, "Not logged in")])
  );
  $("#auth-panel").hidden = Boolean(user);
  $("#new-movie-form").hidden = !user;
  $("#login-hint").hidden = Boolean(user);
}

/** "View trace" link when the server traces searches (SEARCH_TRACE=true); http(s) URLs only. */
function traceLink(s) {
  if (typeof s.traceUrl !== "string" || !/^https?:\/\//i.test(s.traceUrl)) return null;
  return h(
    "a",
    { class: "trace-link small", href: s.traceUrl, target: "_blank", rel: "noopener noreferrer" },
    "View trace in Langfuse ↗"
  );
}

function renderSearch() {
  const box = $("#search-result");
  $("#search-form").querySelector("button").disabled = !state.user || state.searching !== null;
  if (!state.user) {
    box.replaceChildren(h("p", { class: "muted" }, "Log in to search the catalog in plain words (local embeddings + LLM)."));
    return;
  }
  if (state.searching) {
    box.replaceChildren(
      h("p", { class: "loading" }, h("span", { class: "spinner" }), h("span", { id: "search-timer" }, "Searching… 0s"))
    );
    return;
  }
  const s = state.search;
  if (!s) {
    box.replaceChildren();
    return;
  }
  if (s.results.length === 0) {
    fill(box, h("p", { class: "muted" }, `No movie matches “${s.query}”.`), traceLink(s));
    return;
  }
  // Cited movies first (in the model's order), then the other matches by score.
  const byId = new Map(s.results.map((r) => [r._id, r]));
  const ordered = [
    ...s.citedIds.map((id) => byId.get(id)).filter(Boolean),
    ...s.results.filter((r) => !r.cited),
  ];
  fill(
    box,
    s.answer ? h("p", { class: "summary-text" }, s.answer) : null,
    h(
      "p",
      { class: "badges" },
      s.model ? h("span", { class: "badge" }, s.model) : null,
      h("span", { class: "badge" }, s.embedModel),
      traceLink(s)
    ),
    h(
      "ul",
      { class: "search-hits" },
      ordered.map((r) =>
        h(
          "li",
          {},
          h(
            "button",
            { type: "button", class: r.cited ? "movie selected" : "movie", onclick: openSearchHit(r._id) },
            h("strong", {}, r.title),
            r.year ? h("span", { class: "muted" }, ` (${r.year})`) : null,
            r.cited ? h("span", { class: "badge fresh" }, "cited") : null,
            h("span", { class: "muted small" }, ` score ${r.score.toFixed(2)}`),
            r.description ? h("span", { class: "small hit-desc" }, r.description) : null
          )
        )
      )
    )
  );
}

function renderTextSearch() {
  const box = $("#text-result");
  $("#text-form").querySelector("button").disabled = !state.user || state.textSearching !== null;
  if (!state.user) {
    box.replaceChildren(h("p", { class: "muted" }, "Log in to try the keyword search."));
    return;
  }
  if (state.textSearching) {
    box.replaceChildren(
      h("p", { class: "loading" }, h("span", { class: "spinner" }), h("span", { id: "text-timer" }, "Searching… 0s"))
    );
    return;
  }
  const s = state.text;
  if (!s) {
    box.replaceChildren();
    return;
  }
  if (s.results.length === 0) {
    fill(box, h("p", { class: "muted" }, `No movie contains the words of “${s.query}”.`), traceLink(s));
    return;
  }
  // Cited movies first (in the model's order), then the other matches by BM25 score.
  const byId = new Map(s.results.map((r) => [r._id, r]));
  const ordered = [
    ...s.citedIds.map((id) => byId.get(id)).filter(Boolean),
    ...s.results.filter((r) => !r.cited),
  ];
  fill(
    box,
    s.answer ? h("p", { class: "summary-text" }, s.answer) : null,
    h(
      "p",
      { class: "badges" },
      s.model ? h("span", { class: "badge" }, s.model) : null,
      h("span", { class: "badge" }, "BM25 (Atlas Search)"),
      traceLink(s)
    ),
    h(
      "ul",
      { class: "search-hits" },
      ordered.map((r) =>
        h(
          "li",
          {},
          h(
            "button",
            { type: "button", class: r.cited ? "movie selected" : "movie", onclick: openSearchHit(r._id) },
            h("strong", {}, r.title),
            r.year ? h("span", { class: "muted" }, ` (${r.year})`) : null,
            r.cited ? h("span", { class: "badge fresh" }, "cited") : null,
            h("span", { class: "badge source text" }, `bm25 ${r.score.toFixed(1)}`),
            r.description ? h("span", { class: "small hit-desc" }, r.description) : null
          )
        )
      )
    )
  );
}

/** Where a fused result came from: "vector #2 · 0.81", "text #1 · 9.1" (absent list → not shown). */
function sourceBadges(r) {
  return [
    r.vector ? h("span", { class: "badge source vector" }, `vector #${r.vector.rank} · ${r.vector.score.toFixed(2)}`) : null,
    r.text ? h("span", { class: "badge source text" }, `text #${r.text.rank} · ${r.text.score.toFixed(1)}`) : null,
  ];
}

function renderHybrid() {
  const box = $("#hybrid-result");
  $("#hybrid-form").querySelector("button").disabled = !state.user || state.hybridSearching !== null;
  if (!state.user) {
    box.replaceChildren(h("p", { class: "muted" }, "Log in to try the hybrid search."));
    return;
  }
  if (state.hybridSearching) {
    box.replaceChildren(
      h("p", { class: "loading" }, h("span", { class: "spinner" }), h("span", { id: "hybrid-timer" }, "Searching… 0s"))
    );
    return;
  }
  const s = state.hybrid;
  if (!s) {
    box.replaceChildren();
    return;
  }
  if (s.results.length === 0) {
    fill(box, h("p", { class: "muted" }, `No movie matches “${s.query}”.`), traceLink(s));
    return;
  }
  // Cited movies first (in the model's order), then the other results in fused order.
  const byId = new Map(s.results.map((r) => [r._id, r]));
  const ordered = [
    ...s.citedIds.map((id) => byId.get(id)).filter(Boolean),
    ...s.results.filter((r) => !r.cited),
  ];
  fill(
    box,
    s.answer ? h("p", { class: "summary-text" }, s.answer) : null,
    h(
      "p",
      { class: "badges" },
      s.model ? h("span", { class: "badge" }, s.model) : null,
      h("span", { class: "badge" }, s.embedModel),
      h("span", { class: "badge" }, `RRF k=${s.fusion.k}`),
      traceLink(s)
    ),
    h(
      "ul",
      { class: "search-hits" },
      ordered.map((r) =>
        h(
          "li",
          {},
          h(
            "button",
            { type: "button", class: r.cited ? "movie selected" : "movie", onclick: openSearchHit(r._id) },
            h("strong", {}, r.title),
            r.year ? h("span", { class: "muted" }, ` (${r.year})`) : null,
            r.cited ? h("span", { class: "badge fresh" }, "cited") : null,
            h("span", { class: "muted small" }, ` rrf ${r.score.toFixed(4)} `),
            ...sourceBadges(r),
            r.description ? h("span", { class: "small hit-desc" }, r.description) : null
          )
        )
      )
    )
  );
}

function renderMovies() {
  const list = $("#movie-list");
  if (state.movies.length === 0) {
    list.replaceChildren(h("li", { class: "muted" }, state.yearFilter ? "No movies from that year." : "No movies yet."));
    return;
  }
  list.replaceChildren(
    ...state.movies.map((movie) =>
      h(
        "li",
        {},
        h(
          "button",
          {
            type: "button",
            class: movie._id === state.selectedId ? "movie selected" : "movie",
            onclick: () => selectMovie(movie._id),
          },
          h("strong", {}, movie.title),
          movie.year ? h("span", { class: "muted" }, ` (${movie.year})`) : null
        )
      )
    )
  );
}

function renderDetail() {
  const hasMovie = Boolean(selectedMovie());
  $("#empty-detail").hidden = hasMovie;
  for (const id of ["#movie-info", "#summary", "#reviews"]) $(id).hidden = !hasMovie;
  if (!hasMovie) return;
  renderMovieInfo();
  renderSummary();
  renderReviews();
}

function field(name, label, value, attrs = {}) {
  const input =
    attrs.type === "textarea"
      ? h("textarea", { name, rows: attrs.rows ?? 3 }, value ?? "")
      : h("input", { name, value: value ?? "", ...attrs });
  return h("label", { class: "field" }, h("span", {}, label), input);
}

function renderMovieInfo() {
  const movie = selectedMovie();
  const box = $("#movie-info");

  if (state.editingMovie) {
    box.replaceChildren(
      h(
        "form",
        { class: "stack", onsubmit: handleUpdateMovie },
        h("h2", {}, "Edit movie"),
        h("p", { class: "muted small" }, "PUT is a full replacement: empty fields are removed."),
        field("title", "Title *", movie.title, { required: true }),
        field("year", "Year", movie.year, { type: "number" }),
        field("director", "Director", movie.director),
        field("genre", "Genre", movie.genre),
        field("description", "Short description", movie.description, { type: "textarea" }),
        field("plot", "Plot (detailed)", movie.plot, { type: "textarea", rows: 10 }),
        field("cast", "Cast (one per line: Actor as Character)", castToText(movie.cast), { type: "textarea", rows: 8 }),
        h(
          "div",
          { class: "row" },
          h("button", { type: "submit" }, "Save"),
          h(
            "button",
            {
              type: "button",
              class: "secondary",
              onclick: () => {
                state.editingMovie = false;
                renderMovieInfo();
              },
            },
            "Cancel"
          )
        )
      )
    );
    return;
  }

  const meta = [movie.director, movie.genre].filter(Boolean).join(" · ");
  box.replaceChildren(
    h(
      "div",
      { class: "card-head" },
      h("h2", {}, movie.title, movie.year ? h("span", { class: "muted" }, ` (${movie.year})`) : null),
      state.user
        ? h(
            "div",
            { class: "row" },
            h(
              "button",
              {
                type: "button",
                class: "secondary",
                onclick: () => {
                  state.editingMovie = true;
                  state.confirmDeleteMovie = false;
                  renderMovieInfo();
                },
              },
              "Edit"
            ),
            h(
              "button",
              { type: "button", class: "danger", onclick: handleDeleteMovie },
              state.confirmDeleteMovie ? "Click again to delete" : "Delete"
            )
          )
        : null
    ),
    meta ? h("p", { class: "muted" }, meta) : null,
    movie.description ? h("p", { class: "description" }, movie.description) : null,
    movie.cast?.length
      ? h(
          "p",
          { class: "starring" },
          h("strong", {}, "Starring: "),
          movie.cast
            .slice(0, 4)
            .map((c) => c.actor)
            .join(", ")
        )
      : null,
    movie.cast?.length
      ? h(
          "details",
          { class: "cast" },
          h("summary", {}, `Full cast (${movie.cast.length})`),
          h(
            "ul",
            { class: "cast-list" },
            movie.cast.map((c) =>
              h("li", {}, h("span", {}, c.actor), c.role ? h("span", { class: "muted" }, ` as ${c.role}`) : null)
            )
          )
        )
      : null,
    // Collapsed by default: the plot is long and contains spoilers.
    movie.plot
      ? h(
          "details",
          { class: "plot" },
          h("summary", {}, "Plot (contains spoilers)"),
          movie.plot.split(/\n\s*\n/).map((paragraph) => h("p", {}, paragraph.trim()))
        )
      : null
  );
}

function renderSummary() {
  const box = $("#summary");
  if (!selectedMovie()) return;
  const running = state.summarizing !== null;
  const runningHere = running && state.summarizing.movieId === state.selectedId;

  const head = h(
    "div",
    { class: "card-head" },
    h("h3", {}, "✨ AI summary"),
    state.user
      ? h(
          "div",
          { class: "row" },
          h("button", { type: "button", disabled: running, onclick: handleSummarize(false) }, "Summarize"),
          h(
            "button",
            {
              type: "button",
              class: "secondary",
              disabled: running,
              title: "Regenerate (ignored for 5 minutes after the last generation)",
              onclick: handleSummarize(true),
            },
            "↻ Regenerate"
          )
        )
      : null
  );

  let body;
  if (!state.user) {
    body = h("p", { class: "muted" }, "Log in to generate an AI summary of the reviews (local Ollama model).");
  } else if (runningHere) {
    body = h(
      "p",
      { class: "loading" },
      h("span", { class: "spinner" }),
      h("span", { id: "summary-timer" }, "Summarizing with the local LLM… 0s")
    );
  } else if (!state.summary) {
    body = h(
      "p",
      { class: "muted" },
      "Click Summarize to have the local LLM summarize this movie's reviews. The first run takes a few seconds; after that it's cached."
    );
  } else {
    body = renderSummaryResult(state.summary);
  }
  box.replaceChildren(head, body);
}

function renderSummaryResult(s) {
  const stats = h(
    "p",
    { class: "stats" },
    s.averageRating !== null ? h("strong", {}, `★ ${s.averageRating} average`) : null,
    ` · ${s.reviewCount} review${s.reviewCount === 1 ? "" : "s"}`,
    s.summarizedCount < s.reviewCount ? ` (${s.summarizedCount} summarized)` : null
  );
  const badges = h(
    "p",
    { class: "badges" },
    h("span", { class: s.cached ? "badge cached" : "badge fresh" }, s.cached ? "cached" : "freshly generated"),
    h("span", { class: "badge" }, s.model),
    s.generatedAt ? h("span", { class: "muted small" }, `generated ${formatDate(s.generatedAt)}`) : null
  );
  const stale = state.summaryStale
    ? h("p", { class: "notice" }, "Reviews changed since this summary. Click Summarize to update it.")
    : null;

  if (s.summary === null) {
    return h("div", {}, stats, stale, h("p", { class: "muted" }, "No reviews to summarize yet."));
  }
  const list = (title, items, cls) =>
    h(
      "div",
      { class: `pc ${cls}` },
      h("h4", {}, title),
      items.length ? h("ul", {}, items.map((item) => h("li", {}, item))) : h("p", { class: "muted" }, "None mentioned.")
    );

  return h(
    "div",
    {},
    stats,
    badges,
    stale,
    h("p", { class: "summary-text" }, s.summary),
    h("p", {}, "Sentiment: ", h("span", { class: `badge sentiment-${s.sentiment}` }, s.sentiment)),
    h("div", { class: "pros-cons" }, list("👍 Pros", s.pros, "pros"), list("👎 Cons", s.cons, "cons"))
  );
}

function reviewForm({ rating = 5, text = "", submitLabel, onsubmit, onCancel }) {
  return h(
    "form",
    { class: "stack review-form", onsubmit },
    h(
      "div",
      { class: "row" },
      h(
        "select",
        { name: "rating", "aria-label": "Rating" },
        [5, 4, 3, 2, 1].map((n) => h("option", { value: n, selected: n === rating }, `${stars(n)} (${n})`))
      )
    ),
    h("textarea", { name: "text", rows: 3, maxlength: 2000, required: true, placeholder: "What did you think?" }, text),
    h(
      "div",
      { class: "row" },
      h("button", { type: "submit" }, submitLabel),
      onCancel ? h("button", { type: "button", class: "secondary", onclick: onCancel }, "Cancel") : null
    )
  );
}

function renderReviews() {
  const box = $("#reviews");
  if (!selectedMovie()) return;
  const { items, total, page, limit } = state.reviews;
  const lastPage = Math.max(1, Math.ceil(total / limit));

  const reviewItems = items.map((review) => {
    const mine = state.user && review.author?._id === state.user._id;
    if (state.editingReviewId === review._id) {
      return h(
        "li",
        { class: "review" },
        reviewForm({
          rating: review.rating,
          text: review.text,
          submitLabel: "Save review",
          onsubmit: handleUpdateReview(review._id),
          onCancel: () => {
            state.editingReviewId = null;
            renderReviews();
          },
        })
      );
    }
    return h(
      "li",
      { class: "review" },
      h(
        "div",
        { class: "review-head" },
        h("span", { class: "stars", title: `${review.rating}/5` }, stars(review.rating)),
        h("strong", {}, review.author?.displayName || "unknown"),
        mine ? h("span", { class: "badge" }, "you") : null,
        h("span", { class: "muted small" }, formatDate(review.createdAt)),
        mine
          ? h(
              "span",
              { class: "row actions" },
              h(
                "button",
                {
                  type: "button",
                  class: "link",
                  onclick: () => {
                    state.editingReviewId = review._id;
                    state.confirmDeleteReviewId = null;
                    renderReviews();
                  },
                },
                "Edit"
              ),
              h(
                "button",
                { type: "button", class: "link danger-text", onclick: handleDeleteReview(review._id) },
                state.confirmDeleteReviewId === review._id ? "Click again to delete" : "Delete"
              )
            )
          : null
      ),
      h("p", { class: "review-text" }, review.text)
    );
  });

  box.replaceChildren(
    h("div", { class: "card-head" }, h("h3", {}, `Reviews (${total})`), total > limit ? pager(page, lastPage) : null),
    items.length ? h("ul", { class: "review-list" }, reviewItems) : h("p", { class: "muted" }, "No reviews yet."),
    state.user
      ? h(
          "div",
          {},
          h("h4", {}, "Your review"),
          reviewForm({ submitLabel: "Post review", onsubmit: handleCreateReview })
        )
      : h("p", { class: "muted" }, "Log in to write a review.")
  );
}

function pager(page, lastPage) {
  const go = (p) => run(() => loadReviews(p));
  return h(
    "div",
    { class: "row pager" },
    h("button", { type: "button", class: "secondary", disabled: page <= 1, onclick: go(page - 1) }, "‹"),
    h("span", { class: "muted" }, `Page ${page} of ${lastPage}`),
    h("button", { type: "button", class: "secondary", disabled: page >= lastPage, onclick: go(page + 1) }, "›")
  );
}

// ---------- start ----------

async function init() {
  $("#auth-form").addEventListener("submit", handleAuth);
  $("#filter-form").addEventListener("submit", handleFilter);
  $("#clear-filter").addEventListener("click", handleClearFilter);
  $("#new-movie-form").addEventListener("submit", handleCreateMovie);
  $("#text-form").addEventListener("submit", handleTextSearch);
  $("#search-form").addEventListener("submit", handleSearch);
  $("#hybrid-form").addEventListener("submit", handleHybridSearch);
  $("#clear-log").addEventListener("click", () => {
    state.log = [];
    renderLog();
  });

  // Restore the session from the stored refresh token (the access token lives in memory only).
  if (localStorage.getItem(REFRESH_KEY)) {
    try {
      if (await refreshSession()) state.user = await api("GET", "/auth/me");
    } catch {
      clearSession();
    }
  }
  renderAll();
  await run(loadMovies)();
}

init();
