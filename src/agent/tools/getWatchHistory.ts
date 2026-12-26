/** get_watch_history: what the user has seen, and their taste. */
import { buildTasteProfile, getWatchHistory, type HistoryItem, type TasteGroup } from "../../services/watchHistory.service";
import { DEFAULT_K, titleWithYear, type Tool } from "./shared";

const MAX_LISTED_SEEN = 30;

export const getWatchHistoryTool: Tool = async (_args, { userId, state }) => {
  const history = await getWatchHistory(userId);
  const taste = buildTasteProfile(history);
  // From here on the state hides seen movies from the candidates.
  state.history = history;
  state.taste = taste;

  const output: Record<string, unknown> = { seen: history.slice(0, MAX_LISTED_SEEN).map(describeSeen) };
  if (history.length > MAX_LISTED_SEEN) output.more_seen = history.length - MAX_LISTED_SEEN;
  output.likes = {
    genres: taste.likedGenres.map(nameWithRating),
    directors: taste.likedDirectors.map(nameWithRating),
    movies: taste.likedMovies,
  };
  output.dislikes = { genres: taste.dislikedGenres.map(nameWithRating), movies: taste.dislikedMovies };

  let summary = `${history.length} ${history.length === 1 ? "movie" : "movies"} seen`;
  if (taste.likedGenres.length > 0) {
    const topGenres = taste.likedGenres.slice(0, 3).map((genre) => genre.name);
    summary += `, likes ${topGenres.join(", ")}`;
  }

  // Called after a search: also say which of the movies found are still candidates.
  if (state.found.size > 0) {
    const foundButSeen = [...state.found.values()].filter((movie) => state.hasSeen(movie));
    const candidates = state.candidates();
    output.found_but_already_seen = foundButSeen.map((movie) => movie.title);
    output.candidates_left = candidates.slice(0, DEFAULT_K).map((movie) => movie.title);
    summary += `; ${foundButSeen.length} of ${state.found.size} found already seen, ${candidates.length} left`;
  }

  return { output, summary };
};

/** "Inception (2010): liked 5/5" */
const describeSeen = ({ movie, opinion, rating }: HistoryItem): string => {
  const line = `${titleWithYear(movie)}: ${opinion}`;
  return rating === null ? line : `${line} ${rating}/5`;
};

/** "Sci-Fi (4.5/5)" */
const nameWithRating = (group: TasteGroup): string => `${group.name} (${group.averageRating}/5)`;
