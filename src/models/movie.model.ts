import mongoose, { type HydratedDocument } from "mongoose";

export interface CastMember {
  actor: string;
  role?: string; // character name
}

export const MAX_CAST = 200;

export interface IMovie {
  title: string;
  year?: number;
  director?: string;
  genre?: string;
  // Short logline shown in lists.
  description?: string;
  // Detailed plot summary (contains spoilers).
  plot?: string;
  // Credited cast, in billing order.
  cast?: CastMember[];
}

const movieSchema = new mongoose.Schema<IMovie>(
  {
    title: { type: String, required: true, trim: true },
    year: { type: Number },
    director: { type: String, trim: true },
    genre: { type: String, trim: true },
    description: { type: String, trim: true, maxlength: 1000 },
    plot: { type: String, trim: true, maxlength: 10000 },
    cast: {
      type: [
        {
          _id: false,
          actor: { type: String, required: true, trim: true, maxlength: 200 },
          role: { type: String, trim: true, maxlength: 200 },
        },
      ],
      default: undefined, // no empty array on movies without a cast
      validate: {
        validator: (cast: unknown[] | undefined) => !cast || cast.length <= MAX_CAST,
        message: `cast can have at most ${MAX_CAST} members`,
      },
    },
  },
  { timestamps: true }
);

export type MovieDocument = HydratedDocument<IMovie>;

const Movie = mongoose.model<IMovie>("Movie", movieSchema);

export default Movie;
