import mongoose, { type Types } from "mongoose";
import { STRATEGIES, type TonightResult } from "../agent/types";

// One saved run of the "Tonight" recommender: the answer and the whole trajectory, so runs can be
// reopened and compared also when Langfuse isn't running. Private to the user.
export interface IAgentRun extends Omit<TonightResult, "id" | "createdAt"> {
  user: Types.ObjectId;
  promptVersion: string;
  createdAt: Date;
}

const agentRunSchema = new mongoose.Schema<IAgentRun>(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    strategy: { type: String, enum: STRATEGIES, required: true },
    request: { type: String, default: "" }, // empty = by taste alone,
    promptVersion: { type: String, required: true },
    outcome: { type: String, required: true },
    message: { type: String, required: true },
    question: { type: String, default: null },
    stopReason: { type: String, required: true },
    model: { type: String, required: true },
    traceId: { type: String },
    traceUrl: { type: String },
    // Written by our own code and only read back as a whole, so no nested schemas.
    picks: { type: mongoose.Schema.Types.Mixed, required: true },
    steps: { type: mongoose.Schema.Types.Mixed, required: true },
    usage: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  // `model` is also a Document method name; the field is only read from lean results.
  { timestamps: { createdAt: true, updatedAt: false }, suppressReservedKeysWarning: true }
);

agentRunSchema.index({ user: 1, createdAt: -1 });

const AgentRun = mongoose.model<IAgentRun>("AgentRun", agentRunSchema);

export default AgentRun;
