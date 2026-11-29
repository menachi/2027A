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
            description: { type: "string", example: "A thief who steals secrets through dreams." },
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
        Credentials: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "user@example.com" },
            password: { type: "string", minLength: 6, example: "secret123" },
          },
        },
        User: {
          type: "object",
          properties: {
            _id: { type: "string", example: "665f1c2e8b3a4d0012345679" },
            email: { type: "string", format: "email", example: "user@example.com" },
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
