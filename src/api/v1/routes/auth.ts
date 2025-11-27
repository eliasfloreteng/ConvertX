import { Elysia, t } from "elysia";
import { userService } from "../../../pages/user";
import { createApiKey, listApiKeys, revokeApiKey } from "../../services/apiKeyService";

export const auth = new Elysia({ prefix: "/auth" })
  .use(userService)
  .post(
    "/apikey",
    async ({ body, user }) => {
      if (!user) {
        throw new Error("Unauthorized");
      }

      const fullKey = createApiKey(Number(user.id), body.name);

      return {
        apiKey: fullKey,
        name: body.name,
        createdAt: new Date().toISOString(),
      };
    },
    {
      body: t.Object({
        name: t.String(),
      }),
      auth: true,
    },
  )
  .get(
    "/apikeys",
    async ({ user }) => {
      if (!user) {
        throw new Error("Unauthorized");
      }

      const keys = listApiKeys(Number(user.id));

      return {
        apiKeys: keys.map((key) => ({
          id: key.id,
          name: key.name,
          prefix: key.key_prefix,
          createdAt: key.created_at,
          lastUsedAt: key.last_used_at,
        })),
      };
    },
    {
      auth: true,
    },
  )
  .delete(
    "/apikeys/:id",
    async ({ params, user }) => {
      if (!user) {
        throw new Error("Unauthorized");
      }

      const success = revokeApiKey(Number(user.id), Number(params.id));

      if (!success) {
        throw new Error("API key not found");
      }

      return { success: true };
    },
    {
      auth: true,
    },
  );
