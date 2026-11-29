import mongoose, { type HydratedDocument } from "mongoose";

export interface IMovie {
  title: string;
  year?: number;
  director?: string;
  genre?: string;
  description?: string;
}

const movieSchema = new mongoose.Schema<IMovie>(
  {
    title: { type: String, required: true, trim: true },
    year: { type: Number },
    director: { type: String, trim: true },
    genre: { type: String, trim: true },
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

export type MovieDocument = HydratedDocument<IMovie>;

const Movie = mongoose.model<IMovie>("Movie", movieSchema);

export default Movie;
