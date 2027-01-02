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
  diary: null, // GET /watch-history: { items, total, taste }
  diaryExpanded: false,
  toolbox: null, // GET /agent/tools
  tonight: {}, // strategy -> its last result for the current request
  tonightRunning: null, // { startedAt, strategy } while a recommendation is running
  tonightErrors: {}, // strategy -> error message
  nightInfo: null, // GET /movie-night: approaches, agents, limits
  nightFriends: [], // [{ id, name }] chosen for the movie night
  nightFound: [], // people found by the search box
  nights: {}, // approach -> its last run for the current task
  nightErrors: {}, // approach -> error message
  nightTask: null, // the task (as JSON) that `nights` belongs to
  nightRunning: null, // { startedAt, approach } while a movie night is being planned
  nightAnswering: null, // id of the run whose invite is being answered
  invites: [],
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
  state.diary = null;
  state.tonight = {};
  state.tonightErrors = {};
  state.nights = {};
  state.nightErrors = {};
  state.nightFriends = [];
  state.nightFound = [];
  state.invites = [];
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
  await Promise.all([loadDiary(), loadInvites()]);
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
  if (fields.runtime) movie.runtime = Number(fields.runtime);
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

// ---------- diary (watch history) ----------

async function loadDiary() {
  if (!state.user) return;
  state.diary = await api("GET", "/watch-history");
  renderDiary();
  renderMyWatch();
}

const diaryItem = (movieId) => state.diary?.items.find((i) => i.movie._id === movieId) || null;

const handleSaveWatch = run(async (event) => {
  const fields = Object.fromEntries(new FormData(event.target));
  const movie = selectedMovie();
  const body = {};
  if (fields.rating) body.rating = Number(fields.rating);
  if (fields.note.trim()) body.note = fields.note.trim();
  // Noon, so the calendar day stays the same in every time zone nearby.
  if (fields.watchedAt) body.watchedAt = new Date(`${fields.watchedAt}T12:00:00`).toISOString();
  await api("PUT", `/watch-history/${movie._id}`, body);
  toast(`"${movie.title}" is in your diary.`, "success");
  await loadDiary();
});

const handleRemoveWatch = (movieId) =>
  run(async () => {
    await api("DELETE", `/watch-history/${movieId}`);
    toast("Removed from your diary.", "success");
    await loadDiary();
  });

// ---------- tonight (workflow / ReAct / plan) ----------

const STRATEGY_ORDER = ["workflow", "react", "plan"];

async function loadToolbox() {
  state.toolbox = await api("GET", "/agent/tools");
  renderToolbox();
}

const handleTonight = run(async (event) => {
  const form = new FormData(event.target);
  const request = String(form.get("request")).trim();
  const choice = form.get("strategy");
  // A new request starts a new comparison; the same request adds to it.
  if (Object.values(state.tonight).some((r) => r.request !== request)) state.tonight = {};
  state.tonightErrors = {};
  const timer = setInterval(updateTonightTimer, 250);
  try {
    // One after the other: they share one local model.
    for (const strategy of choice === "all" ? STRATEGY_ORDER : [choice]) {
      delete state.tonight[strategy];
      state.tonightRunning = { startedAt: Date.now(), strategy };
      renderTonight();
      try {
        state.tonight[strategy] = await api("POST", "/agent/tonight", { request, strategy });
      } catch (err) {
        if (!(err instanceof ApiError)) throw err;
        state.tonightErrors[strategy] = err.message;
      }
    }
  } finally {
    clearInterval(timer);
    state.tonightRunning = null;
    renderTonight();
  }
});

const strategyName = (id) => state.toolbox?.strategies.find((s) => s.id === id)?.name || id;

function updateTonightTimer() {
  const el = $("#tonight-timer");
  if (el && state.tonightRunning) {
    const seconds = ((Date.now() - state.tonightRunning.startedAt) / 1000).toFixed(0);
    el.textContent = `${strategyName(state.tonightRunning.strategy)} is working… ${seconds}s`;
  }
}

// ---------- movie night (one agent / chain / supervisors) ----------

const APPROACH_ORDER = ["single", "sequential", "supervisor-code", "supervisor-llm"];
const MAX_FRIENDS = 3;

async function loadNightInfo() {
  state.nightInfo = await api("GET", "/movie-night");
  renderNightAgents();
}

async function loadInvites() {
  if (!state.user) return;
  state.invites = await api("GET", "/movie-night/invites");
  renderInvites();
}

let peopleSearchTimer = null;
function handlePeopleInput(event) {
  const q = event.target.value.trim();
  clearTimeout(peopleSearchTimer);
  // Waits until the typing pauses, so there isn't a request for every letter.
  peopleSearchTimer = setTimeout(
    run(async () => {
      const found = q ? await api("GET", `/movie-night/people?q=${encodeURIComponent(q)}`) : [];
      if ($("#night-people").value.trim() !== q) return; // an answer to an older search
      state.nightFound = found;
      renderNightPeople();
    }),
    250
  );
}

function addFriend(person) {
  state.nightFriends.push(person);
  state.nightFound = [];
  $("#night-people").value = "";
  renderNightPeople();
}

function removeFriend(id) {
  state.nightFriends = state.nightFriends.filter((friend) => friend.id !== id);
  renderNightPeople();
}

const handleNight = run(async (event) => {
  if (state.nightFriends.length === 0) {
    toast("Add at least one friend first.");
    return;
  }
  const form = new FormData(event.target);
  const choice = form.get("approach");
  const task = {
    friendIds: state.nightFriends.map((friend) => friend.id),
    request: String(form.get("request")).trim(),
    maxMinutes: form.get("maxMinutes") ? Number(form.get("maxMinutes")) : null,
  };
  // Another task starts a new comparison; the same task adds to it.
  const taskKey = JSON.stringify(task);
  if (state.nightTask !== taskKey) state.nights = {};
  state.nightTask = taskKey;
  state.nightErrors = {};

  const timer = setInterval(updateNightTimer, 250);
  try {
    // One after the other: they share one local model.
    for (const approach of choice === "all" ? APPROACH_ORDER : [choice]) {
      delete state.nights[approach];
      state.nightRunning = { startedAt: Date.now(), approach };
      renderNight();
      try {
        state.nights[approach] = await api("POST", "/movie-night", { approach, ...task });
      } catch (err) {
        if (!(err instanceof ApiError)) throw err;
        state.nightErrors[approach] = err.message;
      }
    }
  } finally {
    clearInterval(timer);
    state.nightRunning = null;
    renderNight();
  }
});

/** The user's yes or no: only a yes sends the invite. */
const handleAnswer = (night, answer) =>
  run(async () => {
    state.nightAnswering = night.id;
    renderNight();
    try {
      state.nights[night.approach] = await api("POST", `/movie-night/runs/${night.id}/answer`, { answer });
      toast(answer === "yes" ? "Invite sent." : "Nothing was sent.", "success");
      await loadInvites();
    } finally {
      state.nightAnswering = null;
      renderNight();
    }
  });

const approachName = (id) => state.nightInfo?.approaches.find((a) => a.id === id)?.name || id;

function updateNightTimer() {
  const el = $("#night-timer");
  if (el && state.nightRunning) {
    const seconds = ((Date.now() - state.nightRunning.startedAt) / 1000).toFixed(0);
    el.textContent = `${approachName(state.nightRunning.approach)} is working… ${seconds}s`;
  }
}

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
  renderTonight();
  renderNight();
  renderDiary();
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

const opinionBadge = (item) =>
  h("span", { class: `badge opinion-${item.opinion}` }, item.rating === null ? "not rated" : stars(item.rating));

function renderDiary() {
  const box = $("#diary-body");
  if (!state.user) {
    box.replaceChildren(h("p", { class: "muted" }, "Log in to keep a private diary of the movies you watched."));
    return;
  }
  if (!state.diary) {
    box.replaceChildren(h("p", { class: "muted" }, "Loading…"));
    return;
  }
  const { items, taste } = state.diary;
  if (items.length === 0) {
    box.replaceChildren(h("p", { class: "muted" }, "Nothing here yet. Pick a movie from the list below and mark it as watched."));
    return;
  }
  const chips = (label, groups, cls) =>
    groups.length
      ? h("p", { class: "badges" }, h("span", { class: "muted small" }, label), groups.map((g) =>
          h("span", { class: `badge ${cls}` }, `${g.name} ${g.averageRating} · ${g.watched}`)))
      : null;
  const shown = state.diaryExpanded ? items : items.slice(0, 5);
  fill(
    box,
    h("p", { class: "stats" }, `${taste.watched} watched · ${taste.rated} rated`, taste.averageRating ? ` · ${taste.averageRating} average` : ""),
    chips("You like", taste.likedGenres.slice(0, 6), "opinion-liked"),
    chips("Not for you", taste.dislikedGenres.slice(0, 6), "opinion-disliked"),
    h(
      "ul",
      { class: "diary-list" },
      shown.map((item) =>
        h(
          "li",
          {},
          h("span", { class: "muted small diary-date" }, new Date(item.watchedAt).toLocaleDateString()),
          h("button", { type: "button", class: "link", onclick: openSearchHit(item.movie._id) }, item.movie.title),
          opinionBadge(item),
          item.source === "review" ? h("span", { class: "badge" }, "from your review") : null,
          item.note ? h("span", { class: "small diary-note" }, item.note) : null
        )
      )
    ),
    items.length > 5
      ? h(
          "button",
          {
            type: "button",
            class: "link",
            onclick: () => {
              state.diaryExpanded = !state.diaryExpanded;
              renderDiary();
            },
          },
          state.diaryExpanded ? "Show fewer" : `Show all ${items.length}`
        )
      : null
  );
}

/** "I watched this" on the selected movie. */
function renderMyWatch() {
  const box = $("#my-watch");
  const movie = selectedMovie();
  if (!movie) return;
  if (!state.user) {
    box.replaceChildren(h("p", { class: "muted" }, "Log in to mark this movie as watched."));
    return;
  }
  const item = diaryItem(movie._id);
  const inDiary = item?.source === "diary";
  const day = (value) => {
    const d = new Date(value);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const today = day(Date.now());
  fill(
    box,
    h(
      "div",
      { class: "card-head" },
      h("h3", {}, inDiary ? "📔 You watched this" : "📔 Did you watch this?"),
      inDiary
        ? h("button", { type: "button", class: "link danger-text", onclick: handleRemoveWatch(movie._id) }, "Remove from diary")
        : null
    ),
    item?.source === "review" ? h("p", { class: "muted small" }, "You reviewed it, so it already counts as watched.") : null,
    h(
      "form",
      { class: "row", onsubmit: handleSaveWatch },
      h(
        "select",
        { name: "rating", "aria-label": "How much did you like it?" },
        h("option", { value: "" }, "No rating"),
        [5, 4, 3, 2, 1].map((n) =>
          h("option", { value: n, selected: item?.rating === n }, `${stars(n)} ${["", "hated it", "didn't like it", "it was OK", "liked it", "loved it"][n]}`)
        )
      ),
      h("input", { name: "watchedAt", type: "date", max: today, value: inDiary ? day(item.watchedAt) : today, "aria-label": "When" }),
      h("input", { name: "note", class: "grow", maxlength: 500, placeholder: "What did you like or not? (private)", value: inDiary ? (item.note ?? "") : "" }),
      h("button", { type: "submit" }, inDiary ? "Update" : "I watched it")
    )
  );
}

const STEP_ICONS = { llm: "🧠", tool: "🔧", guard: "🛡️" };
const DECIDED_BY = { code: "code", model: "model", plan: "plan", user: "you" };
const seconds = (ms) => (ms < 950 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

function renderStep(step) {
  const detail = { ...(step.args ? { args: step.args } : {}), ...(step.output !== undefined ? { output: step.output } : {}) };
  return h(
    "li",
    { class: `step step-${step.kind}${step.error ? " step-error" : ""}` },
    h(
      "div",
      { class: "step-head" },
      h("span", {}, STEP_ICONS[step.kind]),
      h("code", {}, step.name),
      h("span", { class: `badge by-${step.decidedBy}`, title: "Who decided to run this step" }, DECIDED_BY[step.decidedBy]),
      h("span", { class: "muted small" }, seconds(step.ms), step.tokens ? ` · ${step.tokens.input + step.tokens.output} tokens` : "")
    ),
    step.reason ? h("p", { class: "small step-reason" }, step.reason) : null,
    step.kind === "tool" && Object.keys(step.args ?? {}).length ? h("code", { class: "small step-args" }, JSON.stringify(step.args)) : null,
    h("p", { class: "small step-summary" }, `→ ${step.summary}`),
    Object.keys(detail).length
      ? h("details", { class: "small" }, h("summary", {}, "Full data"), h("pre", {}, JSON.stringify(detail, null, 2)))
      : null
  );
}

function renderTonightResult(r) {
  return h(
    "article",
    { class: "tonight-run" },
    h("h3", {}, strategyName(r.strategy)),
    h(
      "p",
      { class: "badges" },
      h("span", { class: "badge" }, seconds(r.usage.ms)),
      h("span", { class: "badge" }, `${r.usage.llmCalls} model calls`),
      h("span", { class: "badge" }, `${r.usage.toolCalls} tool calls`),
      h("span", { class: "badge" }, `${r.usage.inputTokens + r.usage.outputTokens} tokens`),
      r.stopReason !== "completed" ? h("span", { class: "badge opinion-disliked" }, r.stopReason.replace("_", " ")) : null,
      traceLink(r)
    ),
    h("p", { class: "summary-text" }, r.message),
    r.picks.length
      ? h(
          "ol",
          { class: "picks" },
          r.picks.map((p) =>
            h(
              "li",
              {},
              h("button", { type: "button", class: "link", onclick: openSearchHit(p._id) }, p.title),
              h("span", { class: "muted small" }, [p.year, p.genre].filter(Boolean).map((x) => ` · ${x}`).join("")),
              r.request
                ? h("span", { class: "badge", title: "The model's score: tonight's request / your usual taste" }, `request ${p.requestFit}/5 · taste ${p.tasteFit}/5`)
                : h("span", { class: "badge", title: "The model's score: your usual taste" }, `taste ${p.tasteFit}/5`),
              h("div", { class: "small" }, p.reason)
            )
          )
        )
      : null,
    r.question ? h("p", { class: "notice" }, r.question) : null,
    h("details", { open: true }, h("summary", {}, `The path: ${r.steps.length} steps`), h("ol", { class: "steps" }, r.steps.map(renderStep)))
  );
}

function renderTonight() {
  const box = $("#tonight-result");
  $("#tonight-form").querySelector("button").disabled = !state.user || state.tonightRunning !== null;
  renderToolbox();
  if (!state.user) {
    box.replaceChildren(h("p", { class: "muted" }, "Log in to get recommendations based on your diary."));
    return;
  }
  const running = state.tonightRunning;
  const runs = STRATEGY_ORDER.filter((s) => state.tonight[s] || state.tonightErrors[s]);
  fill(
    box,
    running
      ? h("p", { class: "loading" }, h("span", { class: "spinner" }), h("span", { id: "tonight-timer" }, `${strategyName(running.strategy)} is working… 0s`))
      : null,
    runs.length
      ? h(
          "div",
          { class: "tonight-runs" },
          runs.map((s) =>
            state.tonight[s]
              ? renderTonightResult(state.tonight[s])
              : h("article", { class: "tonight-run" }, h("h3", {}, strategyName(s)), h("p", { class: "danger-text" }, state.tonightErrors[s]))
          )
        )
      : null
  );
}

/** The four tools, and how often each implementation called each one for the current request. */
function renderToolbox() {
  const box = $("#toolbox-body");
  const t = state.toolbox;
  if (!t) return;
  const calls = (strategy, tool) => {
    const r = state.tonight[strategy];
    return r ? `${r.usage.toolCounts[tool]}×` : "–";
  };
  const params = (tool) =>
    Object.keys(tool.parameters.properties)
      .map((name) => (tool.parameters.required.includes(name) ? name : `${name}?`))
      .join(", ");
  box.replaceChildren(
    h(
      "div",
      { class: "table-scroll" },
      h(
        "table",
        { class: "toolbox" },
        h("thead", {}, h("tr", {}, h("th", {}, "Tool"), h("th", {}, "What it does (the model reads exactly this)"), t.strategies.map((s) => h("th", { class: "num" }, s.name)))),
        h(
          "tbody",
          {},
          t.tools.map((tool) =>
            h(
              "tr",
              {},
              h("td", {}, h("code", {}, `${tool.name}(${params(tool)})`), h("div", { class: "muted small" }, tool.builtOn)),
              h("td", { class: "small" }, tool.description),
              t.strategies.map((s) => h("td", { class: "num" }, calls(s.id, tool.name)))
            )
          ),
          h(
            "tr",
            {},
            h("td", {}, h("strong", {}, "Who decides the next step")),
            h("td", { class: "small muted" }, `Limits, enforced by code: ${t.limits.maxSteps} steps, ${t.limits.maxTokens} tokens, ${t.limits.timeLimitMs / 1000} s. Model: ${t.model}. All tools are read-only.`),
            t.strategies.map((s) => h("td", { class: "small num", title: s.description }, s.whoDecides))
          )
        )
      )
    )
  );
}

// ---------- movie night ----------

function renderNight() {
  const box = $("#night-result");
  $("#night-form").querySelector("button[type=submit]").disabled = !state.user || state.nightRunning !== null;
  renderNightPeople();
  renderNightAgents();
  renderInvites();
  if (!state.user) {
    box.replaceChildren(h("p", { class: "muted" }, "Log in to plan a movie night."));
    return;
  }
  const running = state.nightRunning;
  const done = APPROACH_ORDER.filter((a) => state.nights[a] || state.nightErrors[a]);
  fill(
    box,
    running
      ? h("p", { class: "loading" }, h("span", { class: "spinner" }), h("span", { id: "night-timer" }, `${approachName(running.approach)} is working… 0s`))
      : null,
    done.length
      ? h(
          "div",
          { class: "tonight-runs" },
          done.map((a) =>
            state.nights[a]
              ? renderNightResult(state.nights[a])
              : h("article", { class: "tonight-run" }, h("h3", {}, approachName(a)), h("p", { class: "danger-text" }, state.nightErrors[a]))
          )
        )
      : null
  );
}

/** The chosen friends, and the search results that can be added. */
function renderNightPeople() {
  $("#night-people").disabled = !state.user || state.nightFriends.length >= MAX_FRIENDS;
  const chosen = new Set(state.nightFriends.map((friend) => friend.id));
  $("#night-found").replaceChildren(
    ...state.nightFound
      .filter((person) => !chosen.has(person.id))
      .map((person) => h("button", { type: "button", class: "chip", onclick: () => addFriend(person) }, `+ ${person.name}`))
  );
  $("#night-friends").replaceChildren(
    ...(state.user ? [h("span", { class: "chip chip-on" }, `${state.user.displayName || "You"} (you)`)] : []),
    ...state.nightFriends.map((friend) =>
      h("button", { type: "button", class: "chip chip-on", "aria-label": `Remove ${friend.name}`, onclick: () => removeFriend(friend.id) }, `${friend.name} ✕`)
    )
  );
}

function renderNightResult(night) {
  const { usage, choice } = night;
  const info = state.nightInfo?.approaches.find((a) => a.id === night.approach);
  return h(
    "article",
    { class: "tonight-run" },
    h("h3", {}, approachName(night.approach)),
    info ? h("p", { class: "muted small" }, info.flow.join(" → ")) : null,
    h(
      "p",
      { class: "badges" },
      h("span", { class: "badge" }, seconds(usage.ms)),
      h("span", { class: "badge" }, `${usage.llmCalls} model calls`),
      h("span", { class: "badge" }, `${usage.toolCalls} tool calls`),
      h("span", { class: "badge" }, `${usage.tokens} tokens`),
      night.stopReason !== "completed" ? h("span", { class: "badge opinion-disliked" }, night.stopReason.replace("_", " ")) : null,
      traceLink(night)
    ),
    h("p", { class: "summary-text" }, night.message),
    choice ? renderNightChoice(choice) : null,
    night.invite ? renderInviteDraft(night) : null,
    h(
      "details",
      { open: true },
      h("summary", {}, `The path: ${night.steps.length} steps`),
      groupByAgent(night.steps).map(({ agent, steps }) =>
        h(
          "section",
          { class: "agent-visit" },
          h("h4", {}, h("span", { class: "badge agent-name" }, agent)),
          h("ol", { class: "steps" }, steps.map(renderStep))
        )
      )
    )
  );
}

function renderNightChoice({ movie, reasons }) {
  const facts = [movie.year, movie.genre, movie.runtime ? `${movie.runtime} min` : null].filter(Boolean);
  return h(
    "div",
    {},
    h(
      "p",
      {},
      h("button", { type: "button", class: "link", onclick: openSearchHit(movie.id) }, movie.title),
      h("span", { class: "muted small" }, facts.map((fact) => ` · ${fact}`).join(""))
    ),
    h(
      "ul",
      { class: "picks" },
      reasons.map(({ name, reason, fit }) =>
        h(
          "li",
          {},
          h("strong", {}, name),
          fit === null ? null : h("span", { class: "badge", title: "The evaluator's score for this person" }, `${fit}/5`),
          h("div", { class: "small" }, reason)
        )
      )
    )
  );
}

/** The invite: with buttons while the run waits for the user's OK. */
function renderInviteDraft(night) {
  const waiting = night.status === "waiting_for_ok";
  const busy = state.nightAnswering !== null;
  const friends = night.people.slice(1).join(", ");
  return h(
    "div",
    { class: "notice invite-draft" },
    h("p", { class: "small muted" }, `Invite to ${friends}`),
    h("p", {}, night.invite),
    waiting
      ? h(
          "div",
          { class: "row" },
          h("button", { type: "button", disabled: busy, onclick: handleAnswer(night, "yes") }, "Send the invite"),
          h("button", { type: "button", class: "secondary", disabled: busy, onclick: handleAnswer(night, "no") }, "Don't send")
        )
      : h("p", { class: "small" }, night.status === "sent" ? "✓ Sent" : "Not sent")
  );
}

/** Steps in a row by the same agent are one visit to it. */
function groupByAgent(steps) {
  const visits = [];
  for (const step of steps) {
    if (visits.at(-1)?.agent !== step.agent) visits.push({ agent: step.agent, steps: [] });
    visits.at(-1).steps.push(step);
  }
  return visits;
}

/** Every agent with its tools and what it sees, and what it cost in each implementation. */
function renderNightAgents() {
  const info = state.nightInfo;
  if (!info) return;
  // The taste agents have one row: "taste (Dana)" and "taste (Bob)" are copies of one agent.
  const kind = (agent) => agent.replace(/ \(.*$/, "");
  const cost = (approach, agent) => {
    const night = state.nights[approach];
    if (!night) return "–";
    const parts = night.usage.agents.filter((a) => kind(a.agent) === kind(agent));
    if (parts.length === 0) return "";
    const sum = (field) => parts.reduce((total, part) => total + part[field], 0);
    const tools = parts.flatMap((part) => part.toolCalls);
    const perTool = [...new Set(tools)].map((tool) => `${tool} ${tools.filter((t) => t === tool).length}×`);
    return [
      h("div", {}, `${sum("llmCalls")} model calls`),
      h("div", { class: "muted small" }, `${sum("tokens")} tokens`),
      ...perTool.map((line) => h("div", { class: "small" }, h("code", {}, line))),
    ];
  };
  const { limits } = info;
  $("#night-agents-body").replaceChildren(
    h(
      "div",
      { class: "table-scroll" },
      h(
        "table",
        { class: "toolbox" },
        h("thead", {}, h("tr", {}, h("th", {}, "Agent"), h("th", {}, "Sees → returns"), info.approaches.map((a) => h("th", { class: "num" }, a.name)))),
        h(
          "tbody",
          {},
          info.agents.map((a) =>
            h(
              "tr",
              {},
              h("td", {}, h("strong", {}, a.agent), a.tools.map((tool) => h("div", { class: "small" }, h("code", {}, tool)))),
              h("td", { class: "small" }, a.sees, h("div", { class: "muted" }, `→ ${a.returns}`)),
              info.approaches.map((approach) => h("td", { class: "num" }, cost(approach.id, a.agent)))
            )
          ),
          h(
            "tr",
            {},
            h("td", {}, h("strong", {}, "Who decides the next step")),
            h(
              "td",
              { class: "small muted" },
              `Limits, enforced by code: ${limits.maxRounds} supervisor rounds, ${limits.agentSteps} steps for an agent that chooses its tools, ${limits.maxTokens} tokens, ${limits.timeLimitMs / 1000} s. Model: ${info.model}.`
            ),
            info.approaches.map((a) => h("td", { class: "small num", title: a.description }, a.whoDecides))
          )
        )
      )
    )
  );
}

function renderInvites() {
  const invites = state.user ? state.invites : [];
  $("#night-invites-count").textContent = String(invites.length);
  $("#night-invites-body").replaceChildren(
    invites.length === 0
      ? h("p", { class: "muted" }, "No invites yet.")
      : h(
          "ul",
          { class: "diary-list" },
          invites.map((invite) =>
            h(
              "li",
              {},
              h("span", { class: "muted small diary-date" }, new Date(invite.createdAt).toLocaleDateString()),
              h("span", { class: "badge" }, invite.sentByMe ? `to ${invite.to.join(", ")}` : `from ${invite.from}`),
              invite.movie ? h("button", { type: "button", class: "link", onclick: openSearchHit(invite.movie.id) }, invite.movie.title) : null,
              h("span", { class: "small diary-note" }, invite.message)
            )
          )
        )
  );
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
  for (const id of ["#movie-info", "#my-watch", "#summary", "#reviews"]) $(id).hidden = !hasMovie;
  if (!hasMovie) return;
  renderMovieInfo();
  renderMyWatch();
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
        field("runtime", "Length (minutes)", movie.runtime, { type: "number", min: 1, max: 1000 }),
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

  const meta = [movie.director, movie.genre, movie.runtime ? `${movie.runtime} min` : null].filter(Boolean).join(" · ");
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
        review.sample ? h("span", { class: "badge", title: "Fictional review from the seed data" }, "sample") : null,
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
  $("#tonight-form").addEventListener("submit", handleTonight);
  $("#night-form").addEventListener("submit", handleNight);
  $("#night-people").addEventListener("input", handlePeopleInput);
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
  await Promise.all([run(loadMovies)(), run(loadToolbox)(), run(loadDiary)(), run(loadNightInfo)(), run(loadInvites)()]);
}

init();
