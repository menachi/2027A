import express from "express";
import { answerInvite, describeMovieNight, findPeople, getNight, listInvites, listNights, planMovieNight } from "../controllers/movieNight.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = express.Router();

/**
 * @openapi
 * tags:
 *   - name: Movie night
 *     description: |
 *       One movie for a group, in four approaches (lecture 8): one agent, a sequential chain, a
 *       supervisor in code and a supervisor with a model.
 */

/**
 * @openapi
 * /movie-night:
 *   get:
 *     tags: [Movie night]
 *     summary: The approaches, the agents with their tools, and the limits
 *     responses:
 *       200: { description: What the demo page shows }
 *   post:
 *     tags: [Movie night]
 *     summary: Find a movie for me and my friends, and write the invite
 *     description: |
 *       Runs one approach until the invite is ready. Nothing is sent: the run waits for
 *       `POST /movie-night/runs/{id}/answer`. Takes 20-180 s on a local model. One run at a time per user.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [approach, friendIds]
 *             properties:
 *               approach: { type: string, enum: [single, sequential, supervisor-code, supervisor-llm] }
 *               friendIds: { type: array, minItems: 1, maxItems: 3, items: { type: string }, description: "From GET /movie-night/people" }
 *               request: { type: string, maxLength: 500, example: "Something light and funny" }
 *               maxMinutes: { type: integer, minimum: 30, maximum: 600, nullable: true, example: 120 }
 *     responses:
 *       200:
 *         description: The movie and the invite that waits for an OK, or no match
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/MovieNightResult' }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       429:
 *         description: A run of this user is still going
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       502: { $ref: '#/components/responses/LlmBadResponse' }
 *       503: { $ref: '#/components/responses/LlmUnavailable' }
 */
router.get("/", describeMovieNight);
router.post("/", requireAuth, planMovieNight);

/**
 * @openapi
 * /movie-night/people:
 *   get:
 *     tags: [Movie night]
 *     summary: Find users to invite, by their public name (at most 10)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: q, required: true, schema: { type: string }, example: dana }
 *     responses:
 *       200:
 *         description: Ids and public names
 *         content:
 *           application/json:
 *             schema: { type: array, items: { type: object, properties: { id: { type: string }, name: { type: string } } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 * /movie-night/invites:
 *   get:
 *     tags: [Movie night]
 *     summary: The latest invites I sent or received
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Invites, newest first }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get("/people", requireAuth, findPeople);
router.get("/invites", requireAuth, listInvites);

/**
 * @openapi
 * /movie-night/runs:
 *   get:
 *     tags: [Movie night]
 *     summary: My latest 20 runs, newest first, without their steps
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Runs
 *         content:
 *           application/json:
 *             schema: { type: array, items: { $ref: '#/components/schemas/MovieNightResult' } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 * /movie-night/runs/{id}:
 *   get:
 *     tags: [Movie night]
 *     summary: One of my runs with its whole trajectory
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200:
 *         description: The run
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/MovieNightResult' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 * /movie-night/runs/{id}/answer:
 *   post:
 *     tags: [Movie night]
 *     summary: Say yes or no to sending the invite
 *     description: Continues the paused run. Only a "yes" sends the invite, once.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [answer], properties: { answer: { type: string, enum: ["yes", "no"] } } }
 *     responses:
 *       200:
 *         description: The finished run
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/MovieNightResult' }
 *       400: { $ref: '#/components/responses/ValidationError' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Already answered
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get("/runs", requireAuth, listNights);
router.get("/runs/:id", requireAuth, getNight);
router.post("/runs/:id/answer", requireAuth, answerInvite);

export default router;
