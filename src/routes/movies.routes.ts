import express from "express";
import {
  getAllMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
} from "../controllers/movies.controller";
import { searchMoviesHandler } from "../controllers/search.controller";
import { requireAuth } from "../middleware/auth.middleware";
import reviewsRouter from "./reviews.routes";

const router = express.Router();

/**
 * @openapi
 * tags:
 *   - name: Movies
 *     description: Movie catalog. Reads are public; writes require a Bearer token.
 */

// Reads are public; writes require a valid access token.

/**
 * @openapi
 * /movies:
 *   get:
 *     tags: [Movies]
 *     summary: List movies
 *     parameters:
 *       - in: query
 *         name: year
 *         schema: { type: number }
 *         description: Only return movies from this year
 *     responses:
 *       200:
 *         description: Array of movies
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Movie' }
 *       400:
 *         description: year is not a number
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get("/", getAllMovies);

/**
 * @openapi
 * /movies/search:
 *   get:
 *     tags: [Movies]
 *     summary: Free-text movie search (RAG)
 *     description: |
 *       Embeds the query (Ollama embedding model), finds the nearest movies with MongoDB
 *       `$vectorSearch`, and asks the LLM to answer using only those movies.
 *       Needs MongoDB with mongot (Atlas or the Atlas Local container); returns 503 otherwise.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string, minLength: 2, maxLength: 300 }
 *         description: What to look for, in plain words
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 20, default: 5 }
 *       - in: query
 *         name: year
 *         schema: { type: integer }
 *       - in: query
 *         name: genre
 *         schema: { type: string }
 *         description: Exact genre (e.g. Sci-Fi)
 *       - in: query
 *         name: answer
 *         schema: { type: boolean, default: true }
 *         description: false returns the ranked matches only, without calling the LLM
 *     responses:
 *       200:
 *         description: The answer and the matching movies
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/MovieSearchResult' }
 *       400:
 *         description: Invalid query parameters
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       502:
 *         description: Unusable LLM output
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       503:
 *         description: Ollama or MongoDB vector search unavailable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
// Before /:id, or "search" would be taken as a movie id.
router.get("/search", requireAuth, searchMoviesHandler);

/**
 * @openapi
 * /movies/{id}:
 *   get:
 *     tags: [Movies]
 *     summary: Get a movie by id
 *     parameters:
 *       - $ref: '#/components/parameters/MovieId'
 *     responses:
 *       200:
 *         description: The movie
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Movie' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get("/:id", getMovieById);

/**
 * @openapi
 * /movies:
 *   post:
 *     tags: [Movies]
 *     summary: Create a movie
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/MovieInput' }
 *     responses:
 *       201:
 *         description: Created movie
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Movie' }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.post("/", requireAuth, createMovie);

/**
 * @openapi
 * /movies/{id}:
 *   put:
 *     tags: [Movies]
 *     summary: Replace a movie
 *     description: Full replacement. Fields omitted from the body are removed from the movie.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/MovieId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/MovieInput' }
 *     responses:
 *       200:
 *         description: Updated movie
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Movie' }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put("/:id", requireAuth, updateMovie);

/**
 * @openapi
 * /movies/{id}:
 *   delete:
 *     tags: [Movies]
 *     summary: Delete a movie
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/MovieId'
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete("/:id", requireAuth, deleteMovie);

// Reviews of a movie (and their LLM summary): /movies/:movieId/reviews
router.use("/:movieId/reviews", reviewsRouter);

export default router;
