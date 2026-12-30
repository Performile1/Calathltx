import { generateText } from 'ai';
import { createCoachHandler } from '../server/coach';
export const maxDuration = 60;
export default {
  fetch: createCoachHandler({
    enabled: () => process.env.COACH_RUNTIME_ENABLED === 'true',
    generate: async (model, system, prompt) => {
      const result = await generateText({
        model,
        system,
        prompt,
        maxOutputTokens: 600,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(35000),
      });
      return result.text;
    },
  }),
};
