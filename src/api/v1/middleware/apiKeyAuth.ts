import { Elysia } from "elysia";
import { validateApiKey } from "../../services/apiKeyService";

export const apiKeyAuth = new Elysia({ name: "api/auth" }).derive(async ({ headers, set }) => {
  const apiKey = headers["x-api-key"];

  if (!apiKey) {
    set.status = 401;
    throw new Error("API key required");
  }

  const user = await validateApiKey(apiKey);

  if (!user) {
    set.status = 401;
    throw new Error("Invalid API key");
  }

  return { user };
});
