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
  // Length in minutes.
  runtime?: number;
  // Short logline shown in lists.
  description?: string;
  // Detailed plot summary (contains spoilers).
  plot?: string;
  // Credited cast, in billing order.
  cast?: CastMember[];
  // Vector of the movie's text for RAG search (see search/movieText.ts). Internal: never
  // selected by default and never sent to clients.
  embedding?: number[];
  // Hash of the embedded text + model; missing/changed means the embedding must be (re)built.
  embeddingHash?: string;
}

const movieSchema = new mongoose.Schema<IMovie>(
  {
    title: { type: String, required: true, trim: true },
    year: { type: Number },
    director: { type: String, trim: true },
    genre: { type: String, trim: true },
    runtime: { type: Number, min: 1, max: 1000 },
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
    embedding: { type: [Number], select: false, default: undefined },
    embeddingHash: { type: String, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.embedding;
        delete ret.embeddingHash;
        return ret;
      },
    },
  }
);

export type MovieDocument = HydratedDocument<IMovie>;

const Movie = mongoose.model<IMovie>("Movie", movieSchema);

export default Movie;
