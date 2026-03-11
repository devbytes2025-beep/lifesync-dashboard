import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { text } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    if (!text || text.trim().length < 5) {
      return new Response(
        JSON.stringify({ corrections: [], correctedText: text }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const MAX_TEXT_LENGTH = 5000;
    if (text.length > MAX_TEXT_LENGTH) {
      return new Response(
        JSON.stringify({ error: `Text is too long. Maximum ${MAX_TEXT_LENGTH} characters allowed.` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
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
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({
            error: "Rate limit exceeded. Please try again in a moment.",
          }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({
            error: "AI credits exhausted. Please add funds.",
          }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    if (toolCall?.function?.arguments) {
      const result = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({ corrections: [], correctedText: text }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("grammar-check error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
