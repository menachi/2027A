import type { Request, Response } from "express";
import config from "../config";
import { searchMovies } from "../services/movieSearch.service";

export const MIN_QUERY_CHARS = 2;
export const MAX_QUERY_CHARS = 300;

const badRequest = (res: Response, error: string) => res.status(400).json({ error });

// GET /movies/search?q=...&limit=&year=&genre=&answer=false
export const searchMoviesHandler = async (req: Request, res: Response) => {
  const { q, limit, year, genre, answer } = req.query;

  if (typeof q !== "string" || q.trim().length < MIN_QUERY_CHARS) {
    return badRequest(res, `q is required (at least ${MIN_QUERY_CHARS} characters)`);
  }
  if (q.length > MAX_QUERY_CHARS) {
    return badRequest(res, `q must be at most ${MAX_QUERY_CHARS} characters`);
  }

  let limitNum = config.searchDefaultLimit;
  if (limit !== undefined) {
    limitNum = Number(limit);
    if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > config.searchMaxLimit) {
      return badRequest(res, `limit must be an integer from 1 to ${config.searchMaxLimit}`);
    }
  }

  let yearNum: number | undefined;
  if (year !== undefined) {
    yearNum = Number(year);
    if (!Number.isInteger(yearNum)) return badRequest(res, "year must be a number");
  }

  if (genre !== undefined && (typeof genre !== "string" || !genre.trim())) {
    return badRequest(res, "genre must be a non-empty string");
  }

  const result = await searchMovies(
    {
      q: q.trim(),
      limit: limitNum,
      year: yearNum,
      genre: typeof genre === "string" ? genre.trim() : undefined,
      answer: answer !== "false",
    },
    { userId: req.user?.id }
  );
  res.json(result);
};
