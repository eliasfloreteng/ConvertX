import { Elysia } from "elysia";
import { apiErrorHandler } from "./middleware/errorHandler";
import { jobs } from "./routes/jobs";
import { converters } from "./routes/converters";
import { auth } from "./routes/auth";

export const apiV1 = new Elysia({ prefix: "/api/v1" })
  .use(apiErrorHandler)
  .use(jobs)
  .use(converters)
  .use(auth);
