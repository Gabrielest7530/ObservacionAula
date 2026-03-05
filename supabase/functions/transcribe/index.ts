/// <reference lib="deno.ns" />
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type, x-supabase-client-info, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/**
 * Realiza reintentos con backoff exponencial
 */
async function transcribeWithRetry(
    audioFile: File,
    apiKey: string,
    maxRetries: number = 3
): Promise<string> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            console.log(`[Transcribe] Intento ${attempt}/${maxRetries} con OpenAI Whisper`);

            const openaiFormData = new FormData();
            openaiFormData.append("file", audioFile);
            openaiFormData.append("model", "whisper-1");
            openaiFormData.append("language", "es");

            // Usar timeout más generoso para pequeños chunks
            const timeoutMs = audioFile.size < 50000 ? 20000 : 30000;

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

            const response = await fetch(
                "https://api.openai.com/v1/audio/transcriptions",
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${apiKey}`,
                    },
                    body: openaiFormData,
                    signal: controller.signal,
                }
            );

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorData = await response.text();
                const errorMessage = `HTTP ${response.status}: ${errorData}`;
                throw new Error(errorMessage);
            }

            const data = await response.json();

            if (!data.text) {
                throw new Error("Respuesta sin texto de OpenAI");
            }

            console.log(`[Transcribe] Éxito en intento ${attempt}`);
            return data.text;

        } catch (err) {
            lastError = err instanceof Error ? err : new Error(String(err));
            const errorMsg = lastError.message;

            // Timeout o error de conexión
            if (errorMsg.includes("AbortError") || errorMsg.includes("timeout")) {
                console.error(`[Transcribe] Timeout en intento ${attempt}, reintentando...`);
            } else {
                console.error(`[Transcribe] Error en intento ${attempt}:`, errorMsg);
            }

            // Si es el último intento o es un error fatal (401, 413), no reintentar
            if (attempt === maxRetries || errorMsg.includes("HTTP 401") || errorMsg.includes("HTTP 413")) {
                break;
            }

            // Backoff exponencial: 500ms, 1s, 2s para chunks pequeños
            const baseDelay = audioFile.size < 50000 ? 500 : 1000;
            const delayMs = Math.pow(2, attempt - 1) * baseDelay;
            console.log(`[Transcribe] Reintentando en ${delayMs}ms...`);
            await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
    }

    throw new Error(
        `Transcripción falló después de ${maxRetries} intentos: ${lastError?.message}`
    );
}

serve(async (req: Request): Promise<Response> => {
    // 🔹 Respuesta obligatoria al preflight
    if (req.method === "OPTIONS") {
        return new Response("ok", {
            status: 200,
            headers: corsHeaders,
        });
    }

    try {
        if (req.method !== "POST") {
            return new Response(
                JSON.stringify({ error: "Método no permitido" }),
                {
                    status: 405,
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                }
            );
        }

        console.log("[Transcribe] Procesando solicitud POST");

        // Obtener el FormData
        let audioFile: File | null = null;

        try {
            const formData = await req.formData();
            audioFile = formData.get("file") as File | null;
        } catch (e) {
            console.error("[Transcribe] Error al parsear FormData:", e);
            return new Response(
                JSON.stringify({ error: "No se pudo parsear el audio enviado" }),
                {
                    status: 400,
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                }
            );
        }

        if (!audioFile) {
            console.error("[Transcribe] No se proporcionó archivo de audio");
            return new Response(
                JSON.stringify({ error: "No se proporcionó archivo de audio." }),
                {
                    status: 400,
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                }
            );
        }

        // Validar tamaño del archivo (máximo 25MB para Whisper)
        if (audioFile.size === 0) {
            console.error("[Transcribe] Archivo de audio vacío");
            return new Response(
                JSON.stringify({ error: "El archivo de audio está vacío." }),
                {
                    status: 400,
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                }
            );
        }

        if (audioFile.size > 25 * 1024 * 1024) {
            console.error(`[Transcribe] Archivo demasiado grande: ${audioFile.size} bytes`);
            return new Response(
                JSON.stringify({
                    error: "El archivo es demasiado grande (máximo 25MB)",
                }),
                {
                    status: 413,
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                }
            );
        }

        console.log(`[Transcribe] Archivo recibido: ${audioFile.name}, tamaño: ${audioFile.size} bytes`);

        const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

        if (!OPENAI_API_KEY) {
            console.error("[Transcribe] OPENAI_API_KEY no configurada");
            return new Response(
                JSON.stringify({ error: "Servidor no configurado correctamente" }),
                {
                    status: 500,
                    headers: { ...corsHeaders, "Content-Type": "application/json" },
                }
            );
        }

        // Realizar transcripción con reintentos
        // Usar 2 intentos para chunks pequeños, 3 para completos
        const maxRetries = audioFile.size < 50000 ? 2 : 3;
        const text = await transcribeWithRetry(audioFile, OPENAI_API_KEY, maxRetries);

        return new Response(
            JSON.stringify({ text }),
            {
                status: 200,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
        );

    } catch (err) {
        const errorMessage =
            err instanceof Error ? err.message : "Error interno del servidor";

        console.error("[Transcribe] Error fatal:", errorMessage);

        // Determinar el código de estado apropiado
        let statusCode = 500;
        let userMessage = "Error al transcribir el audio";

        if (errorMessage.includes("HTTP 429")) {
            statusCode = 429;
            userMessage = "Demasiadas solicitudes. Intenta de nuevo en un momento.";
        } else if (errorMessage.includes("HTTP 401")) {
            statusCode = 500;
            userMessage = "Error de configuración del servidor";
        } else if (errorMessage.includes("HTTP 413")) {
            statusCode = 413;
            userMessage = "El archivo de audio es demasiado grande";
        } else if (errorMessage.includes("Respuesta sin texto")) {
            statusCode = 500;
            userMessage = "OpenAI no pudo procesar el audio";
        } else if (errorMessage.includes("Timeout") || errorMessage.includes("AbortError")) {
            statusCode = 504;
            userMessage = "La solicitud tardó demasiado. Intenta de nuevo.";
        }

        return new Response(
            JSON.stringify({
                error: userMessage,
                details: errorMessage,
            }),
            {
                status: statusCode,
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            }
        );
    }
});