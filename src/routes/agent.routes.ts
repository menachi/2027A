import express from "express";
import { getRun, listRuns, listTools, tonight } from "../controllers/agent.controller";
import { requireAuth } from "../middleware/auth.middleware";

const router = express.Router();

/**
 * @openapi
 * tags:
 *   - name: Agent
 *     description: |
 *       "What should I watch tonight?" in three implementations over the same four tools:
 *       a fixed workflow, a ReAct agent and a Plan-and-Execute agent.
 */

/**
 * @openapi
 * /agent/tools:
 *   get:
 *     tags: [Agent]
 *     summary: The tools the agent can use, the three strategies and the limits
 *     responses:
 *       200:
 *         description: The toolbox
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/AgentToolbox' }
 */
router.get("/tools", listTools);

/**
 * @openapi
 * /agent/tonight:
 *   post:
 *     tags: [Agent]
 *     summary: Recommend up to 3 movies for tonight that I haven't seen
 *     description: |
 *       Runs one strategy and returns the picks with the whole trajectory: every model call, tool
 *       call and code check, who decided it, its time and its tokens. Takes 10-60 s on a local
 *       model. One run at a time per user.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               request: { type: string, maxLength: 500, description: "What you feel like tonight, 2-500 characters. Leave it out or empty to get picks by your taste alone.", example: "Like Inception, but lighter, recent, and new to me." }
 *               strategy: { type: string, enum: [workflow, react, plan], default: react }
 *     responses:
 *       200:
 *         description: The recommendation and its trajectory
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/TonightResult' }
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
router.post("/tonight", requireAuth, tonight);

/**
 * @openapi
 * /agent/runs:
 *   get:
 *     tags: [Agent]
 *     summary: My latest 20 runs, newest first, without their steps
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Runs
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/TonightResult' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 * /agent/runs/{id}:
 *   get:
 *     tags: [Agent]
 *     summary: One of my runs with its whole trajectory
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200:
 *         description: The run
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/TonightResult' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get("/runs", requireAuth, listRuns);
router.get("/runs/:id", requireAuth, getRun);

export default router;
