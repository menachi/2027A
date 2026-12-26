import path from "path";
import swaggerJsdoc from "swagger-jsdoc";

// Base OpenAPI definition. Paths are collected from the @openapi JSDoc blocks in routes/*.routes.ts.
const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Movie Reviews API",
      version: "1.0.0",
      description:
        "REST API for a movie review system. Movie writes require a Bearer access token from /auth/login or /auth/register.",
    },
    servers: [{ url: "/" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        Error: {
          type: "object",
          properties: { error: { type: "string" } },
          example: { error: "Movie not found" },
        },
        MovieInput: {
          type: "object",
          required: ["title"],
          properties: {
            title: { type: "string", example: "Inception" },
            year: { type: "number", example: 2010 },
            director: { type: "string", example: "Christopher Nolan" },
            genre: { type: "string", example: "Sci-Fi" },
            runtime: { type: "number", minimum: 1, maximum: 1000, description: "Length in minutes", example: 148 },
            description: {
              type: "string",
              maxLength: 1000,
              description: "Short logline",
              example: "A thief who steals secrets through dreams.",
            },
            plot: {
              type: "string",
              maxLength: 10000,
              description: "Detailed plot summary (contains spoilers)",
              example: "Dom Cobb and his partner Arthur specialize in extraction...",
            },
            cast: {
              type: "array",
              maxItems: 200,
              description: "Credited cast in billing order",
              items: { $ref: "#/components/schemas/CastMember" },
            },
          },
        },
        CastMember: {
          type: "object",
          required: ["actor"],
          properties: {
            actor: { type: "string", maxLength: 200, example: "Leonardo DiCaprio" },
            role: { type: "string", maxLength: 200, example: "Dom Cobb" },
          },
        },
        Movie: {
          allOf: [
            { $ref: "#/components/schemas/MovieInput" },
            {
              type: "object",
              properties: {
                _id: { type: "string", example: "665f1c2e8b3a4d0012345678" },
                createdAt: { type: "string", format: "date-time" },
                updatedAt: { type: "string", format: "date-time" },
              },
            },
          ],
        },
        TextSearchResult: {
          type: "object",
          description: "Like MovieSearchResult, but from the keyword (BM25) search only",
          properties: {
            mode: { type: "string", enum: ["text"] },
            query: { type: "string", example: "Al Pacino" },
            answer: { type: "string", nullable: true },
            citedIds: { type: "array", items: { type: "string" } },
            results: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  _id: { type: "string" },
                  title: { type: "string" },
                  year: { type: "number" },
                  director: { type: "string" },
                  genre: { type: "string" },
                  description: { type: "string" },
                  score: { type: "number", description: "BM25 searchScore (unbounded)", example: 9.04 },
                  cited: { type: "boolean" },
                },
              },
            },
            model: { type: "string", nullable: true },
            traceId: { type: "string" },
            traceUrl: { type: "string" },
          },
        },
        HybridSearchResult: {
          type: "object",
          description: "Like MovieSearchResult, plus where each result was found and the fusion settings",
          properties: {
            mode: { type: "string", enum: ["hybrid"] },
            query: { type: "string", example: "Al Pacino and Robert De Niro face off" },
            answer: { type: "string", nullable: true },
            citedIds: { type: "array", items: { type: "string" } },
            results: {
              type: "array",
              description: "Fused results, best first (Reciprocal Rank Fusion of the keyword and vector lists)",
              items: {
                type: "object",
                properties: {
                  _id: { type: "string" },
                  title: { type: "string" },
                  year: { type: "number" },
                  director: { type: "string" },
                  genre: { type: "string" },
                  description: { type: "string" },
                  score: { type: "number", description: "RRF score: Σ weight / (k + rank)", example: 0.0325 },
                  cited: { type: "boolean" },
                  vector: {
                    type: "object",
                    description: "Absent if the vector search didn't find it (or it scored under SEARCH_MIN_SCORE)",
                    properties: { rank: { type: "integer" }, score: { type: "number", description: "0..1" } },
                  },
                  text: {
                    type: "object",
                    description: "Absent if the keyword search didn't find it",
                    properties: { rank: { type: "integer" }, score: { type: "number", description: "BM25 searchScore" } },
                  },
                },
              },
            },
            model: { type: "string", nullable: true },
            embedModel: { type: "string" },
            fusion: {
              type: "object",
              properties: {
                method: { type: "string", enum: ["rrf"] },
                k: { type: "integer", example: 60 },
                weights: { type: "object", properties: { vector: { type: "number" }, text: { type: "number" } } },
                candidatesPerList: { type: "integer", example: 20 },
                minVectorScore: { type: "number", example: 0.76 },
              },
            },
            traceId: { type: "string" },
            traceUrl: { type: "string" },
          },
        },
        MovieSearchResult: {
          type: "object",
          properties: {
            query: { type: "string", example: "a heist inside people's dreams" },
            answer: {
              type: "string",
              nullable: true,
              description: "LLM answer grounded in the results; null with answer=false or when nothing matched",
              example: "Inception (2010) fits best: a thief steals secrets by entering people's dreams.",
            },
            citedIds: {
              type: "array",
              items: { type: "string" },
              description: "Ids of the movies the answer relies on, best first (a subset of results)",
            },
            results: {
              type: "array",
              description: "Nearest movies by vector similarity, best first",
              items: {
                type: "object",
                properties: {
                  _id: { type: "string" },
                  title: { type: "string" },
                  year: { type: "number" },
                  director: { type: "string" },
                  genre: { type: "string" },
                  description: { type: "string" },
                  score: { type: "number", description: "vectorSearchScore, 0..1", example: 0.78 },
                  cited: { type: "boolean" },
                },
              },
            },
            model: { type: "string", nullable: true, example: "llama3.1:8b" },
            embedModel: { type: "string", example: "nomic-embed-text" },
            traceId: {
              type: "string",
              description: "Only when the server runs with SEARCH_TRACE=true: the OpenTelemetry/Langfuse trace id.",
            },
            traceUrl: {
              type: "string",
              description: "Only when tracing is on: link to this search's trace in the Langfuse UI.",
              example: "http://localhost:3001/project/movie-reviews/traces/4bf92f3577b34da6a3ce929d0e0e4736",
            },
          },
        },
        Credentials: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "user@example.com" },
            password: { type: "string", minLength: 6, example: "secret123" },
            displayName: {
              type: "string",
              maxLength: 50,
              example: "Alice",
              description: "Register only. Public name shown on reviews; defaults to the part of the email before @.",
            },
          },
        },
        User: {
          type: "object",
          properties: {
            _id: { type: "string", example: "665f1c2e8b3a4d0012345679" },
            email: { type: "string", format: "email", example: "user@example.com" },
            displayName: { type: "string", example: "user" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        TokenPair: {
          type: "object",
          properties: {
            accessToken: { type: "string" },
            refreshToken: { type: "string" },
          },
        },
        AuthResponse: {
          allOf: [
            {
              type: "object",
              properties: { user: { $ref: "#/components/schemas/User" } },
            },
            { $ref: "#/components/schemas/TokenPair" },
          ],
        },
        ReviewInput: {
          type: "object",
          required: ["rating", "text"],
          properties: {
            rating: { type: "integer", minimum: 1, maximum: 5, example: 4 },
            text: { type: "string", maxLength: 2000, example: "Great visuals, but the plot drags." },
          },
        },
        Review: {
          allOf: [
            { $ref: "#/components/schemas/ReviewInput" },
            {
              type: "object",
              properties: {
                _id: { type: "string", example: "665f1c2e8b3a4d00123456aa" },
                movie: { type: "string", example: "665f1c2e8b3a4d0012345678" },
                author: {
                  type: "object",
                  description: "Only the public name; the email is never returned.",
                  properties: {
                    _id: { type: "string", example: "665f1c2e8b3a4d0012345679" },
                    displayName: { type: "string", example: "Alice" },
                  },
                },
                sample: {
                  type: "boolean",
                  description: "True on the seed data's fictional reviews; missing on reviews written through the API.",
                },
                createdAt: { type: "string", format: "date-time" },
                updatedAt: { type: "string", format: "date-time" },
              },
            },
          ],
        },
        ReviewList: {
          type: "object",
          properties: {
            items: { type: "array", items: { $ref: "#/components/schemas/Review" } },
            total: { type: "integer", example: 42 },
            page: { type: "integer", example: 1 },
            limit: { type: "integer", example: 20 },
          },
        },
        ReviewSummary: {
          type: "object",
          properties: {
            movieId: { type: "string" },
            reviewCount: { type: "integer", description: "All reviews of the movie (live)", example: 12 },
            averageRating: {
              type: "number",
              nullable: true,
              description: "Average over all reviews (live), rounded to 1 decimal",
              example: 3.8,
            },
            summarizedCount: { type: "integer", description: "Reviews sent to the LLM", example: 12 },
            summary: { type: "string", nullable: true },
            pros: { type: "array", items: { type: "string" } },
            cons: { type: "array", items: { type: "string" } },
            sentiment: { type: "string", enum: ["positive", "mixed", "negative"], nullable: true },
            model: { type: "string", example: "llama3.1:8b" },
            cached: { type: "boolean" },
            generatedAt: { type: "string", format: "date-time", nullable: true },
          },
        },
        WatchEntryInput: {
          type: "object",
          properties: {
            rating: { type: "integer", minimum: 1, maximum: 5, nullable: true, description: "How much I liked it (optional)", example: 5 },
            note: { type: "string", maxLength: 500, nullable: true, description: "Private note", example: "Loved the time-loop idea" },
            watchedAt: { type: "string", format: "date-time" },
          },
        },
        WatchHistoryItem: {
          type: "object",
          properties: {
            movie: {
              type: "object",
              properties: {
                _id: { type: "string" },
                title: { type: "string", example: "Inception" },
                year: { type: "number", example: 2010 },
                director: { type: "string" },
                genre: { type: "string", example: "Sci-Fi" },
              },
            },
            watchedAt: { type: "string", format: "date-time" },
            rating: { type: "integer", nullable: true },
            opinion: { type: "string", enum: ["liked", "neutral", "disliked", "unrated"] },
            note: { type: "string", nullable: true },
            source: { type: "string", enum: ["diary", "review"], description: "review: known only from a review the user wrote" },
          },
        },
        TasteGroup: {
          type: "object",
          properties: { name: { type: "string" }, watched: { type: "integer" }, averageRating: { type: "number", nullable: true } },
        },
        WatchHistory: {
          type: "object",
          properties: {
            items: { type: "array", items: { $ref: "#/components/schemas/WatchHistoryItem" } },
            total: { type: "integer" },
            taste: {
              type: "object",
              properties: {
                watched: { type: "integer" },
                rated: { type: "integer" },
                averageRating: { type: "number", nullable: true },
                likedGenres: { type: "array", items: { $ref: "#/components/schemas/TasteGroup" } },
                dislikedGenres: { type: "array", items: { $ref: "#/components/schemas/TasteGroup" } },
                likedDirectors: { type: "array", items: { $ref: "#/components/schemas/TasteGroup" } },
                likedMovies: { type: "array", items: { type: "string" } },
                dislikedMovies: { type: "array", items: { type: "string" } },
              },
            },
          },
        },
        AgentToolbox: {
          type: "object",
          properties: {
            model: { type: "string", example: "qwen2.5" },
            limits: {
              type: "object",
              properties: { maxSteps: { type: "integer" }, maxTokens: { type: "integer" }, timeLimitMs: { type: "integer" } },
            },
            tools: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string", example: "search_movies" },
                  access: { type: "string", enum: ["read"] },
                  description: { type: "string", description: "Exactly what the model reads" },
                  builtOn: { type: "string" },
                  parameters: { type: "object" },
                },
              },
            },
            strategies: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", enum: ["workflow", "react", "plan"] },
                  name: { type: "string" },
                  whoDecides: { type: "string" },
                  description: { type: "string" },
                },
              },
            },
          },
        },
        MovieNightResult: {
          type: "object",
          properties: {
            id: { type: "string" },
            approach: { type: "string", enum: ["single", "sequential", "supervisor-code", "supervisor-llm"] },
            status: { type: "string", enum: ["waiting_for_ok", "sent", "declined", "no_match"] },
            message: { type: "string" },
            people: { type: "array", items: { type: "string" } },
            maxMinutes: { type: "integer", nullable: true },
            briefs: { type: "array", items: { type: "object" }, description: "What each taste agent returned" },
            choice: { type: "object", nullable: true, description: "The movie, with a reason and a 1-5 fit per person" },
            invite: { type: "string", nullable: true, description: "The text of the invite" },
            stopReason: { type: "string", example: "completed" },
            steps: { type: "array", items: { type: "object" }, description: "The trajectory: as in TonightResult, plus the agent of each step" },
            usage: { type: "object", description: "Totals, and the same per agent in `agents`" },
            model: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            traceUrl: { type: "string" },
          },
        },
        TonightResult: {
          type: "object",
          properties: {
            id: { type: "string" },
            strategy: { type: "string", enum: ["workflow", "react", "plan"] },
            request: { type: "string", description: "Empty when the picks are by taste alone" },
            outcome: { type: "string", enum: ["recommendations", "question", "none"] },
            message: { type: "string" },
            picks: {
              type: "array",
              maxItems: 3,
              items: {
                type: "object",
                properties: {
                  _id: { type: "string" },
                  title: { type: "string" },
                  year: { type: "number" },
                  genre: { type: "string" },
                  averageRating: { type: "number", nullable: true },
                  reason: { type: "string" },
                  requestFit: { type: "integer", minimum: 1, maximum: 5 },
                  tasteFit: { type: "integer", minimum: 1, maximum: 5 },
                },
              },
            },
            question: { type: "string", nullable: true },
            steps: {
              type: "array",
              description: "The trajectory, in order",
              items: {
                type: "object",
                properties: {
                  index: { type: "integer" },
                  kind: { type: "string", enum: ["llm", "tool", "guard"] },
                  name: { type: "string" },
                  decidedBy: { type: "string", enum: ["code", "model", "plan"] },
                  reason: { type: "string" },
                  args: { type: "object" },
                  summary: { type: "string" },
                  output: {},
                  error: { type: "string" },
                  ms: { type: "integer" },
                  tokens: { type: "object", properties: { input: { type: "integer" }, output: { type: "integer" } } },
                },
              },
            },
            stopReason: { type: "string", enum: ["completed", "step_limit", "repetition", "token_limit", "time_limit"] },
            usage: {
              type: "object",
              properties: {
                llmCalls: { type: "integer" },
                toolCalls: { type: "integer" },
                toolCounts: { type: "object", additionalProperties: { type: "integer" } },
                inputTokens: { type: "integer" },
                outputTokens: { type: "integer" },
                ms: { type: "integer" },
              },
            },
            model: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            traceId: { type: "string" },
            traceUrl: { type: "string", description: "Only when tracing is on" },
          },
        },
        RefreshTokenBody: {
          type: "object",
          required: ["refreshToken"],
          properties: { refreshToken: { type: "string" } },
        },
      },
      parameters: {
        MovieId: {
          in: "path",
          name: "id",
          required: true,
          schema: { type: "string" },
          description: "Movie ObjectId",
        },
        MovieIdPath: {
          in: "path",
          name: "movieId",
          required: true,
          schema: { type: "string" },
          description: "Movie ObjectId",
        },
        ReviewId: {
          in: "path",
          name: "reviewId",
          required: true,
          schema: { type: "string" },
          description: "Review ObjectId",
        },
      },
      responses: {
        Unauthorized: {
          description: "Missing, invalid or expired access token",
          content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
        },
        NotFound: {
          description: "Resource not found (also returned for malformed ids)",
          content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
        },
        Forbidden: {
          description: "Authenticated, but not allowed (e.g. not the review's author)",
          content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
        },
        Conflict: {
          description: "Duplicate (e.g. you already reviewed this movie)",
          content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
        },
        LlmBadResponse: {
          description: "The LLM returned unusable output",
          content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
        },
        LlmUnavailable: {
          description: "The LLM (Ollama) is unreachable, timed out, or the model is not pulled",
          content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
        },
        ValidationError: {
          description: "Validation failed",
          content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
        },
      },
    },
  },
  // .ts when run from source (tsx, ts-jest), .js when run from dist/ (tsc keeps the comments).
  apis: [path.join(__dirname, "routes", "*.routes.{ts,js}")],
};

export default swaggerJsdoc(options);
