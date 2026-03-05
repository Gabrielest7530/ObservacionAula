import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM_PROMPT = `Eres un experto en pedagogy de la Nueva Escuela Mexicana (NEM) y análisis de observación de aula método Stallings.

Tu tarea es analizar las 10 instantáneas de observación y generar un informe estructurado siguiendo la metodología Stallings, con sugerencias basadas en los principios de la Nueva Escuela Mexicana.

INSTRUCCIONES NEM:
- Enfoca las sugerencias en el desarrollo integral del estudiante
- Promueve el aprendizaje basado en proyectos, STEAM, y enfoques sociocríticos
- Considera la inclusión y atención a la diversidad
- Fomenta la evaluación formativa y retroalimentación
- Apoya el uso de materiales educativos diversos y el Libro de Texto Gratuito
- Promueve la participación activa de estudiantes

ESTRUCTURA DE RESPUESTA (JSON):
1. summary: Porcentajes de actividades académicas/no académicas, instrucción activa/pasiva, uso de materiales
2. timeAnalysis: Análisis cualitativo del tiempo de instrucción
3. studentInvolvement: Análisis del involucramiento estudiantil
4. materialUsage: Análisis del uso de materiales educativos
5. goodPractices: Lista de prácticas observadas que deben destacarse
6. suggestions: OBJETO con 3 categorías de sugerencias NEM:
   - immediate: Acciones inmediatas que el docente puede implementar (máx 3)
   - didactic: Sugerencias sobre estrategia didáctica (máx 3)
   - professional: Sugerencias de desarrollo profesional (máx 3)
7. snapshotDetails: Array con el análisis de cada una de las 10 instantáneas

REGLAS PARA SUGERENCIAS:
- Las sugerencias deben ser específicas, prácticas y aplicables
- Deben estar enfocadas en mejorar la práctica docente
- Deben alinearse a los principios de la NEM
- Si el indicador es positivo (alta instrucción activa, uso de materiales), NO sugerirás mejora en esa área
- Las sugerencias de "felicitación" van en goodPractices
- Las sugerencias de "mejora" van en suggestions

Responde EXCLUSIVAMENTE con el JSON estructurado, sin texto adicional.`;

const STALLINGS_SCHEMA = {
  type: "object",
  properties: {
    summary: {
      type: "object",
      properties: {
        academicPercent: { type: "number" },
        nonAcademicPercent: { type: "number" },
        activeInstructionPercent: { type: "number" },
        passiveInstructionPercent: { type: "number" },
        wholeGroupPercent: { type: "number" },
        materialUsagePercent: { type: "number" },
        uninvolvedSnapshots: { type: "number" },
      },
      required: ["academicPercent", "nonAcademicPercent", "activeInstructionPercent", "passiveInstructionPercent", "wholeGroupPercent", "materialUsagePercent", "uninvolvedSnapshots"],
    },
    timeAnalysis: { type: "string" },
    studentInvolvement: { type: "string" },
    materialUsage: { type: "string" },
    goodPractices: { type: "array", items: { type: "string" } },
    suggestions: {
      type: "object",
      properties: {
        immediate: { type: "array", items: { type: "string" } },
        didactic: { type: "array", items: { type: "string" } },
        professional: { type: "array", items: { type: "string" } },
      },
      required: ["immediate", "didactic", "professional"],
    },
    snapshotDetails: {
      type: "array",
      items: {
        type: "object",
        properties: {
          number: { type: "number" },
          activityType: { type: "string" },
          isAcademic: { type: "boolean" },
          instructionType: { type: "string" },
          involvementLevel: { type: "string" },
          materialUsed: { type: "string" },
          groupSize: { type: "string" },
        },
        required: ["number", "activityType", "isAcademic", "instructionType", "involvementLevel", "materialUsed", "groupSize"],
      },
    },
  },
  required: ["summary", "timeAnalysis", "studentInvolvement", "materialUsage", "goodPractices", "suggestions", "snapshotDetails"],
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured in Supabase secrets");
    }

    const body = await req.json();
    const { snapshots, teacherName, grade, group } = body;

    if (!snapshots || !Array.isArray(snapshots) || snapshots.length !== 10) {
      return new Response(
        JSON.stringify({ error: "Se requieren exactamente 10 instantáneas." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const prompt = buildPrompt(snapshots, teacherName, grade, group);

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
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: prompt },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "stallings_analysis",
                description:
                  "Return a structured Stallings observation analysis with 6 sections",
                parameters: STALLINGS_SCHEMA,
              },
            },
          ],
          tool_choice: {
            type: "function",
            function: { name: "stallings_analysis" },
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);

      return new Response(
        JSON.stringify({
          error: `AI gateway error (${response.status})`,
          details: errorText,
        }),
        {
          status: response.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const data = await response.json();

    const toolCall = data?.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall?.function?.arguments) {
      console.error("No tool_call returned:", data);
      return new Response(
        JSON.stringify({
          error: "La IA no devolvió análisis estructurado.",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const analysis = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify({ analysis }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Edge Function Error:", error);

    return new Response(
      JSON.stringify({
        error:
          error instanceof Error ? error.message : "Unexpected server error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function buildPrompt(
  snapshots: string[],
  teacherName: string,
  grade: string,
  group: string
): string {
  let prompt = `ANÁLISIS DE OBSERVACIÓN DE AULA - MÉTODO STALLINGS\n`;
  prompt += `=================================================\n\n`;
  prompt += `Docente: ${teacherName}\n`;
  prompt += `Grado: ${grade} | Grupo: ${group}\n\n`;
  prompt += `INSTRUCCIONES:\n`;
  prompt += `- Analiza cada una de las 10 instantáneas de observación\n`;
  prompt += `- Clasifica las actividades como académicas o no académicas\n`;
  prompt += `- Identifica tipo de instrucción (activa/pasiva)\n`;
  prompt += `- Evalúa el nivel de involucramiento estudiantil\n`;
  prompt += `- Documenta el uso de materiales educativos\n`;
  prompt += `- Genera sugerencias basadas en la Nueva Escuela Mexicana\n\n`;
  prompt += `INSTANTÁNEAS REGISTRADAS:\n`;
  prompt += `-----------------------\n`;

  snapshots.forEach((snap, index) => {
    prompt += `\nInstantánea ${index + 1}:\n${snap || "(sin descripción)"}\n`;
  });

  prompt += `\n\n`;
  prompt += `Por favor, genera el análisis completo en el formato JSON especificado.`;

  return prompt;
}
