import mongoose, { type Types } from "mongoose";
import { APPROACHES, type NightResult, type NightStatus } from "../movieNight/types";

// One saved movie night: the result and the whole trajectory. Private to the user who asked.
export interface INightRun extends Omit<NightResult, "status"> {
  user: Types.ObjectId;
  // "answering": the user's yes or no is being handled right now, so a second click is refused.
  status: NightStatus | "answering";
  promptVersion: string;
  createdAt: Date;
}

const { Mixed } = mongoose.Schema.Types;

const nightRunSchema = new mongoose.Schema<INightRun>(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    approach: { type: String, enum: APPROACHES, required: true },
    status: { type: String, required: true },
    request: { type: String, default: "" },
    people: { type: [String], required: true },
    maxMinutes: { type: Number, default: null },
    message: { type: String, required: true },
    invite: { type: String, default: null },
    stopReason: { type: String, required: true },
    model: { type: String, required: true },
    promptVersion: { type: String, required: true },
    traceId: { type: String },
    traceUrl: { type: String },
    // Written by our own code and only read back as a whole, so no nested schemas.
    briefs: { type: Mixed, required: true },
    choice: { type: Mixed, default: null },
    steps: { type: Mixed, required: true },
    usage: { type: Mixed, required: true },
  },
  // `model` is also a Document method name; the field is only read from lean results.
  { timestamps: { createdAt: true, updatedAt: false }, suppressReservedKeysWarning: true }
);

nightRunSchema.index({ user: 1, createdAt: -1 });

const NightRun = mongoose.model<INightRun>("NightRun", nightRunSchema);

export default NightRun;
