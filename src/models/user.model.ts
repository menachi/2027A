import mongoose, { type HydratedDocument } from "mongoose";

export interface IUser {
  email: string;
  // Public name shown on reviews (the email is never exposed publicly).
  displayName?: string;
  password: string;
  refreshTokens: string[];
}

// Password hashing/comparison lives in utils/password.ts; this model only stores the hash.
const userSchema = new mongoose.Schema<IUser>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "is not a valid email address"],
    },
    displayName: { type: String, trim: true, maxlength: 50 },
    password: { type: String, required: true, select: false },
    // Currently valid refresh tokens (one per active session/device).
    refreshTokens: { type: [String], select: false, default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.password;
        delete ret.refreshTokens;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export type UserDocument = HydratedDocument<IUser>;

const User = mongoose.model<IUser>("User", userSchema);

export default User;
