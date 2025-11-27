import { Elysia } from "elysia";

export const apiErrorHandler = new Elysia({ name: "api/error" }).onError(
  ({ error, code, set }) => {
    set.headers["content-type"] = "application/json";

    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("API Error:", { code, error: errorMessage });

    if (code === "NOT_FOUND") {
      set.status = 404;
      return {
        error: {
          code: "NOT_FOUND",
          message: "Resource not found",
          statusCode: 404,
        },
      };
    }

    if (code === "VALIDATION") {
      set.status = 400;
      return {
        error: {
          code: "VALIDATION_ERROR",
          message: errorMessage || "Invalid request parameters",
          statusCode: 400,
        },
      };
    }

    if (code === "PARSE") {
      set.status = 400;
      return {
        error: {
          code: "PARSE_ERROR",
          message: "Failed to parse request body",
          statusCode: 400,
        },
      };
    }

    // Check if error message indicates auth failure
    if (
      errorMessage === "API key required" ||
      errorMessage === "Invalid API key" ||
      errorMessage === "Unauthorized"
    ) {
      set.status = 401;
      return {
        error: {
          code: "INVALID_API_KEY",
          message: errorMessage,
          statusCode: 401,
        },
      };
    }

    // Check for ownership/permission errors
    if (errorMessage.includes("not found") || errorMessage.includes("does not exist")) {
      set.status = 404;
      return {
        error: {
          code: "NOT_FOUND",
          message: errorMessage,
          statusCode: 404,
        },
      };
    }

    // Default error
    set.status = 500;
    return {
      error: {
        code: "INTERNAL_ERROR",
        message: "An internal error occurred",
        statusCode: 500,
      },
    };
  },
);
