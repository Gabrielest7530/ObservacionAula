import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const { selections, indicators } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const prompt = buildPrompt(selections, indicators);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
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
            content: `Eres un asesor pedagógico experto en la Nueva Escuela Mexicana (NEM). Tu tarea es generar sugerencias de mejora para docentes basándote en una rúbrica de evaluación. 

Reglas:
- Para niveles 1 y 2: genera una sugerencia amable, específica y práctica de mejora pedagógica basada en los principios de la NEM. Incluye una acción concreta que el docente pueda implementar.
- Para nivel 3: no generes nada (omite).
- Para nivel 4: redacta una felicitación breve destacando la buena práctica observada.

Responde EXCLUSIVAMENTE en formato JSON array con objetos que tengan: indicatorId, indicatorName, level, message, type ("improvement" o "congratulation"). No incluyas nivel 3 en la respuesta.`
          },
          { role: "user", content: prompt }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "generate_suggestions",
              description: "Generate pedagogical suggestions based on rubric evaluation",
              parameters: {
                type: "object",
                properties: {
                  suggestions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        indicatorId: { type: "string" },
                        indicatorName: { type: "string" },
                        level: { type: "number" },
                        message: { type: "string" },
                        type: { type: "string", enum: ["improvement", "congratulation"] }
                      },
                      required: ["indicatorId", "indicatorName", "level", "message", "type"],
                      additionalProperties: false
                    }
                  }
                },
                required: ["suggestions"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "generate_suggestions" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Límite de solicitudes excedido. Intenta de nuevo en unos minutos." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA agotados." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    let suggestions = [];
    if (toolCall?.function?.arguments) {
      const parsed = JSON.parse(toolCall.function.arguments);
      suggestions = parsed.suggestions || [];
    }

    return new Response(JSON.stringify({ suggestions }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function buildPrompt(selections: Record<string, number>, indicators: Array<{ id: string; name: string }>) {
  let prompt = "Evaluación de visita al aula. Resultados de la rúbrica:\n\n";
  for (const ind of indicators) {
    const level = selections[ind.id];
    if (level !== undefined) {
      prompt += `- ${ind.name}: Nivel ${level}\n`;
    }
  }
  prompt += "\nGenera las sugerencias correspondientes según las reglas indicadas.";
  return prompt;
}
