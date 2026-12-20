// MongoDB can't run $vectorSearch: no search engine (mongot), e.g. plain Community mongod.
// The central error handler in app.ts maps it to a 503.
export class SearchUnavailableError extends Error {
  readonly status = 503;
  constructor(message: string) {
    super(message);
    this.name = "SearchUnavailableError";
  }
}

const SEARCH_NOT_ENABLED_CODE = 31082;

/** True for the server error returned when search commands/stages aren't available. */
export const isSearchNotEnabledError = (err: unknown): boolean => {
  const e = err as { code?: unknown; message?: unknown } | null;
  return (
    e?.code === SEARCH_NOT_ENABLED_CODE ||
    (typeof e?.message === "string" &&
      /requires additional configuration|mongot|search index management/i.test(e.message))
  );
};

export const SEARCH_SETUP_HINT =
  "Vector search needs MongoDB with mongot: run `npm run db:search:up` and use the default MONGO_URI (localhost:27018)";
