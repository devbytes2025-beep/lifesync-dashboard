import { createServerFn } from '@tanstack/react-start';
import { streamChatCompletion, GatewayError } from '@lovable.dev/ai-gateway';
import { z } from 'zod';
import { requireCloudAuth } from './cloud-auth.server';

const input = z.object({ text: z.string().max(5000) });
const output = z.object({
  corrections: z.array(z.object({ original: z.string(), suggestion: z.string(), reason: z.string() })),
  correctedText: z.string(),
});

export const grammarCheck = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => input.parse(data))
  .handler(async ({ data: { text } }) => {
    await requireCloudAuth();
    if (text.trim().length < 5) return { corrections: [], correctedText: text };
    try {
      const stream = await streamChatCompletion({
          model: "google/gemini-3-flash-preview",
          messages: [
            {
              role: "system",
              content: `You are a precise English grammar and spelling checker. Analyze the given text very carefully word by word.

You MUST respond using the check_grammar tool.

Rules:
- Read every single word carefully before making suggestions
- Only flag genuine grammatical errors, spelling mistakes, incorrect verb tenses, subject-verb disagreement, wrong word usage, and punctuation errors
- Do NOT flag informal/casual writing style, slang used intentionally, or stylistic choices
- Do NOT flag contractions (e.g. "don't", "can't") as errors
- Do NOT suggest changes that alter the author's intended meaning
- The "original" field must be the EXACT text from the input — copy it character for character
- The "suggestion" field must be the minimal correction needed
- The "reason" field must clearly explain the specific grammar rule violated
- Provide the full corrected text with all corrections applied
- If the text has no genuine errors, return empty corrections array and the original text as correctedText
- Be conservative: when in doubt, do NOT flag it`,
            },
            {
              role: "user",
              content: `Check this text for grammar errors:\n\n"${text}"`,
            },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "check_grammar",
                description:
                  "Return grammar check results with corrections and corrected text.",
                parameters: {
                  type: "object",
                  properties: {
                    corrections: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          original: {
                            type: "string",
                            description: "The incorrect word or phrase",
                          },
                          suggestion: {
                            type: "string",
                            description: "The corrected word or phrase",
                          },
                          reason: {
                            type: "string",
                            description:
                              "Brief explanation of why it is wrong",
                          },
                        },
                        required: ["original", "suggestion", "reason"],
                        additionalProperties: false,
                      },
                    },
                    correctedText: {
                      type: "string",
                      description:
                        "The full text with all corrections applied",
                    },
                  },
                  required: ["corrections", "correctedText"],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: {
            type: "function",
            function: { name: "check_grammar" },
          },
      });
      let args = '';
      let finishReason: string | null = null;
      let refused = false;
      for await (const event of stream) {
        const choice = event.choices[0];
        if (!choice) continue;
        if (choice.delta.refusal) refused = true;
        if (choice.finish_reason) finishReason = choice.finish_reason;
        for (const tool of choice.delta.tool_calls ?? []) {
          if (tool.index === 0) args += tool.function?.arguments ?? '';
        }
      }
      if (refused || finishReason === 'content_filter') throw new Error('The text could not be checked.');
      if (finishReason !== 'tool_calls' && finishReason !== 'stop') throw new Error('The grammar check did not complete.');
      return args ? output.parse(JSON.parse(args)) : { corrections: [], correctedText: text };
    } catch (error) {
      if (error instanceof GatewayError) {
        if (error.httpStatus === 429) throw new Error('Rate limit exceeded. Please try again in a moment.');
        if (error.httpStatus === 402) throw new Error('AI credits exhausted. Please add funds.');
      }
      throw new Error('An internal error occurred. Please try again.');
    }
  });
