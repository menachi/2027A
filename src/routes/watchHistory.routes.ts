import express from "express";
import { deleteWatchEntry, listWatchHistory, saveWatchEntry } from "../controllers/watchHistory.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = express.Router();

/**
 * @openapi
 * tags:
 *   - name: Watch history
 *     description: The user's private viewing diary and the taste profile computed from it.
 */

router.use(requireAuth);

/**
 * @openapi
 * /watch-history:
 *   get:
 *     tags: [Watch history]
 *     summary: Everything I have seen, and my taste profile
 *     description: |
 *       The diary entries plus the movies the user reviewed (`source` tells which), most recent
 *       first. `taste` is computed from the ratings by code, without an LLM.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: The history and the taste profile
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/WatchHistory' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get("/", listWatchHistory);

/**
 * @openapi
 * /watch-history/{movieId}:
 *   put:
 *     tags: [Watch history]
 *     summary: Mark a movie as watched, or update how much I liked it
 *     description: Replaces the entry's rating and note (omitted = removed). An omitted date keeps the old one (now, for a new entry).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/MovieIdPath'
 *     requestBody:
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/WatchEntryInput' }
 *     responses:
 *       200:
 *         description: Entry updated
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/WatchHistoryItem' }
 *       201:
 *         description: Entry created
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/WatchHistoryItem' }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   delete:
 *     tags: [Watch history]
 *     summary: Remove a movie from my diary
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/MovieIdPath'
 *     responses:
 *       204:
 *         description: Removed
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.put("/:movieId", saveWatchEntry);
router.delete("/:movieId", deleteWatchEntry);

export default router;
