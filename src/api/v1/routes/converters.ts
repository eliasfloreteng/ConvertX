import { Elysia } from "elysia";
import { getAllInputs, getAllTargets, getPossibleTargets } from "../../../converters/main";
import { apiKeyAuth } from "../middleware/apiKeyAuth";

export const converters = new Elysia({ prefix: "/converters" })
  .use(apiKeyAuth)
  .get("/", () => {
    const allTargets = getAllTargets();
    const converterList: Record<string, { from: string[]; to: string[] }> = {};

    // Build converter list with inputs and outputs
    for (const converterName in allTargets) {
      const inputs = getAllInputs(converterName);
      const outputs = allTargets[converterName];

      converterList[converterName] = {
        from: inputs || [],
        to: outputs || [],
      };
    }

    return {
      converters: converterList,
    };
  })
  .get("/formats", ({ query }) => {
    const from = query.from;

    if (!from) {
      throw new Error("Missing 'from' query parameter");
    }

    const targets = getPossibleTargets(from);

    return {
      from,
      targets,
    };
  });
