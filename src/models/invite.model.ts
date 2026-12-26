import mongoose, { type Types } from "mongoose";

export const MAX_INVITE_CHARS = 600;

/** An invite to a movie night, shown in the app to whoever sent it and whoever it was sent to. */
export interface IInvite {
  // The run that wrote it. Unique, so an invite can't be sent twice.
  run: Types.ObjectId;
  from: Types.ObjectId;
  to: Types.ObjectId[];
  movie: Types.ObjectId;
  message: string;
  createdAt: Date;
}

const inviteSchema = new mongoose.Schema<IInvite>(
  {
    run: { type: mongoose.Schema.Types.ObjectId, ref: "NightRun", required: true, unique: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    to: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], required: true },
    movie: { type: mongoose.Schema.Types.ObjectId, ref: "Movie", required: true },
    message: { type: String, required: true, trim: true, maxlength: MAX_INVITE_CHARS },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

inviteSchema.index({ from: 1, createdAt: -1 });
inviteSchema.index({ to: 1, createdAt: -1 });

const Invite = mongoose.model<IInvite>("Invite", inviteSchema);

export default Invite;
