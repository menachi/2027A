import express from "express";
import {
  listReviews,
  getReview,
  createReview,
  updateReview,
  deleteReview,
  getReviewSummary,
} from "../controllers/reviews.controller";
import { requireAuth } from "../middleware/auth.middleware";

// mergeParams: :movieId comes from the parent mount in movies.routes.ts.
const router = express.Router({ mergeParams: true });

/**
 * @openapi
 * tags:
 *   - name: Reviews
 *     description: Reviews of a movie and their LLM summary. Reads are public; writes require a Bearer token, and only the author can change or delete a review.
 */

/**
 * @openapi
 * /movies/{movieId}/reviews:
 *   get:
 *     tags: [Reviews]
 *     summary: List a movie's reviews (newest first)
 *     parameters:
 *       - $ref: '#/components/parameters/MovieIdPath'
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *     responses:
 *       200:
 *         description: A page of reviews
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ReviewList' }
 *       400:
 *         description: Invalid page or limit
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get("/", listReviews);

/**
 * @openapi
 * /movies/{movieId}/reviews/summary:
 *   get:
 *     tags: [Reviews]
 *     summary: LLM summary of the movie's reviews
 *     description: >
 *       Summarizes the newest reviews that fit the prompt budget, using the local Ollama model.
 *       The result is cached until a review is added, edited or deleted. An uncached summary
 *       usually takes 5-15 s (longer when the model first loads). `reviewCount` and
 *       `averageRating` always cover all reviews and are computed live, not by the LLM.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/MovieIdPath'
 *       - in: query
 *         name: refresh
 *         schema: { type: boolean }
 *         description: Regenerate even if cached. Ignored while the cached summary is younger than the cooldown (default 5 minutes).
 *     responses:
 *       200:
 *         description: The summary (summary fields are null/empty when the movie has no reviews)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ReviewSummary' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       502: { $ref: '#/components/responses/LlmBadResponse' }
 *       503: { $ref: '#/components/responses/LlmUnavailable' }
 */
router.get("/summary", requireAuth, getReviewSummary);

/**
 * @openapi
 * /movies/{movieId}/reviews/{reviewId}:
 *   get:
 *     tags: [Reviews]
 *     summary: Get a review
 *     parameters:
 *       - $ref: '#/components/parameters/MovieIdPath'
 *       - $ref: '#/components/parameters/ReviewId'
 *     responses:
 *       200:
 *         description: The review
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Review' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get("/:reviewId", getReview);

/**
 * @openapi
 * /movies/{movieId}/reviews:
 *   post:
 *     tags: [Reviews]
 *     summary: Review a movie (one review per user per movie)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/MovieIdPath'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ReviewInput' }
 *     responses:
 *       201:
 *         description: Created review
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Review' }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.post("/", requireAuth, createReview);

/**
 * @openapi
 * /movies/{movieId}/reviews/{reviewId}:
 *   put:
 *     tags: [Reviews]
 *     summary: Replace your review
 *     description: Full replacement, so rating and text are both required.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/MovieIdPath'
 *       - $ref: '#/components/parameters/ReviewId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ReviewInput' }
 *     responses:
 *       200:
 *         description: Updated review
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Review' }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put("/:reviewId", requireAuth, updateReview);

/**
 * @openapi
 * /movies/{movieId}/reviews/{reviewId}:
 *   delete:
 *     tags: [Reviews]
 *     summary: Delete your review
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/MovieIdPath'
 *       - $ref: '#/components/parameters/ReviewId'
 *     responses:
 *       204: { description: Deleted }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.delete("/:reviewId", requireAuth, deleteReview);

export default router;
