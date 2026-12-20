import type { Request, Response } from "express";
import config from "../config";
import { hybridSearchMovies } from "../services/hybridSearch.service";
import { searchMovies, type MovieSearchParams } from "../services/movieSearch.service";
import { keywordSearchMovies } from "../services/textSearch.service";

export const MIN_QUERY_CHARS = 2;
export const MAX_QUERY_CHARS = 300;

const badRequest = (res: Response, error: string) => res.status(400).json({ error });

/** Validates the query string shared by all three searches: the params, or a 400 message. */
const parseSearchParams = (query: Request["query"]): MovieSearchParams | string => {
  const { q, limit, year, genre, answer } = query;

  if (typeof q !== "string" || q.trim().length < MIN_QUERY_CHARS) {
    return `q is required (at least ${MIN_QUERY_CHARS} characters)`;
  }
  if (q.length > MAX_QUERY_CHARS) {
    return `q must be at most ${MAX_QUERY_CHARS} characters`;
  }

  let limitNum = config.searchDefaultLimit;
  if (limit !== undefined) {
    limitNum = Number(limit);
    if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > config.searchMaxLimit) {
      return `limit must be an integer from 1 to ${config.searchMaxLimit}`;
    }
  }

  let yearNum: number | undefined;
  if (year !== undefined) {
    yearNum = Number(year);
    if (!Number.isInteger(yearNum)) return "year must be a number";
  }

  if (genre !== undefined && (typeof genre !== "string" || !genre.trim())) {
    return "genre must be a non-empty string";
  }

  return {
    q: q.trim(),
    limit: limitNum,
    year: yearNum,
    genre: typeof genre === "string" ? genre.trim() : undefined,
    answer: answer !== "false",
  };
};

// GET /movies/search?q=...&limit=&year=&genre=&answer=false  (RAG: vector search + LLM)
export const searchMoviesHandler = async (req: Request, res: Response) => {
  const params = parseSearchParams(req.query);
  if (typeof params === "string") return badRequest(res, params);
  res.json(await searchMovies(params, { userId: req.user?.id }));
};

// GET /movies/search/hybrid?...  (same parameters: keyword + vector search, fused, + LLM)
export const hybridSearchHandler = async (req: Request, res: Response) => {
  const params = parseSearchParams(req.query);
  if (typeof params === "string") return badRequest(res, params);
  res.json(await hybridSearchMovies(params, { userId: req.user?.id }));
};

// GET /movies/search/text?...  (same parameters: keyword (BM25) search only, + LLM)
export const textSearchHandler = async (req: Request, res: Response) => {
  const params = parseSearchParams(req.query);
  if (typeof params === "string") return badRequest(res, params);
  res.json(await keywordSearchMovies(params, { userId: req.user?.id }));
};
