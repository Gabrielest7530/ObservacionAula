# Arquitectura de Solución de Transcripción

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    OBSERVACIÓN STALLINGS - 10 INSTANTÁNEAS               │
└─────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────┐
│ INSTANCIA 1 - 10 (Loop)                                                   │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │ 1️⃣ CAPTURA DE AUDIO (useAudioRecorder Hook)                     │   │
│  ├──────────────────────────────────────────────────────────────────┤   │
│  │  ┌────────────────────────────────────────────────────────┐     │   │
│  │  │ getUserMedia() con opciones:                           │     │   │
│  │  │ ✓ echoCancellation: true                              │     │   │
│  │  │ ✓ noiseSuppression: true                              │     │   │
│  │  │ ✓ autoGainControl: true                               │     │   │
│  │  └────────────────────────────────────────────────────────┘     │   │
│  │                                                                   │   │
│  │  Detección automática de MIME Type:                             │   │
│  │  ┌─────────────────────────────────────────┐                   │   │
│  │  │ 1. audio/webm;codecs=opus (óptimo)     │                   │   │
│  │  │ 2. audio/webm                          │                   │   │
│  │  │ 3. audio/mp4                           │                   │   │
│  │  │ 4. audio/ogg;codecs=opus               │                   │   │
│  │  │ 5. audio/ogg                           │                   │   │
│  │  └─────────────────────────────────────────┘                   │   │
│  │                                                                   │   │
│  │  Grabación: 10 segundos con timer visual                       │   │
│  │  Output: Blob de audio ✓                                       │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                              ⬇️                                           │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │ 2️⃣ TRANSCRIPCIÓN CON REINTENTOS (transcriptionService)         │   │
│  ├──────────────────────────────────────────────────────────────────┤   │
│  │                                                                   │   │
│  │ transcribeAudio(blob, {                                         │   │
│  │   maxRetries: 3,                                              │   │
│  │   initialDelayMs: 1000                                        │   │
│  │ })                                                              │   │
│  │                                                                   │   │
│  │ ┌─────────────────────────────────────────────────────────┐   │   │
│  │ │ INTENTO 1:                                              │   │   │
│  │ │ ├─ Validar blob (size > 0)                              │   │   │
│  │ │ ├─ Enviar via fetch() a /functions/v1/transcribe       │   │   │
│  │ │ ├─ Headers: Authorization Bearer + Content-Type         │   │   │
│  │ │ └─ FormData con archivo                                  │   │   │
│  │ │ ✓ Éxito? → Retornar texto  🎉                           │   │   │
│  │ │ ✗ Fallo? ↓ Intento 2                                     │   │   │
│  │ │    (espera 1s exponencial)                               │   │   │
│  │ └─────────────────────────────────────────────────────────┘   │   │
│  │                                                                   │   │
│  │ ┌─────────────────────────────────────────────────────────┐   │   │
│  │ │ INTENTO 2:                                              │   │   │
│  │ │ ├─ Reintento (espera 1s = 2^(1-1) * 1000ms)            │   │   │
│  │ │ ✓ Éxito? → Retornar texto  🎉                           │   │   │
│  │ │ ✗ Fallo? ↓ Intento 3                                     │   │   │
│  │ │    (espera 2s)                                            │   │   │
│  │ └─────────────────────────────────────────────────────────┘   │   │
│  │                                                                   │   │
│  │ ┌─────────────────────────────────────────────────────────┐   │   │
│  │ │ INTENTO 3:                                              │   │   │
│  │ │ ├─ Reintento (espera 2s = 2^(2-1) * 1000ms)            │   │   │
│  │ │ ✓ Éxito? → Retornar texto  🎉                           │   │   │
│  │ │ ✗ Fallo? → Error después de 3 intentos  ❌              │   │   │
│  │ └─────────────────────────────────────────────────────────┘   │   │
│  │                                                                   │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                              ⬇️                                           │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │ 3️⃣ MANEJO DE RESULTADO                                          │   │
│  ├──────────────────────────────────────────────────────────────────┤   │
│  │                                                                   │   │
│  │  Caso ✓ Éxito:                                                  │   │
│  │  ├─ updateSnapshot(index, text)                                │   │
│  │  ├─ Toast: ✓ Instantánea X transcrita correctamente            │   │
│  │  └─ snap.trim ? mostrar borde izquierdo verde                 │   │
│  │                                                                   │   │
│  │  Caso ❌ Error:                                                  │   │
│  │  ├─ Si \"vacío\": \"El audio no se capturó correctamente\"        │   │
│  │  ├─ Si \"NotAllowedError\": \"Permiso de micrófono denegado\"   │   │
│  │  ├─ Si \"después de 3\": \"Verifica conexión a internet\"       │   │
│  │  └─ Console.error con detalles completos                        │   │
│  │                                                                   │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                           │
└──────────────────────────────────────────────────────────────────────────┘

                               Loop completo

┌──────────────────────────────────────────────────────────────────────────┐
│ VALIDACIÓN FINAL: filledCount === 10                                     │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                           │
│  ✓ Todos los campos completados + 10/10 instantáneas                   │
│  └─→ Habilitar botón \"Analizar con IA\"                              │
│      └─→ Enviar a /stallings-report para análisis con IA             │
│                                                                           │
└──────────────────────────────────────────────────────────────────────────┘
```

## 🔄 Pipeline de Transcripción en Servidor

```
┌─────────────────────────────────────────────────────────────────────────┐
│ SUPABASE FUNCTION: /functions/transcribe                                │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ 1. Verificar OPTIONS (CORS Preflight)                           │  │
│  │    └─→ Return 200 OK                                             │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ 2. Validar Método POST                                           │  │
│  │    └─→ Si no POST: Error 405                                    │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ 3. Parsear FormData                                              │  │
│  │    ├─ Obtener archivo                                            │  │
│  │    └─ Si no existe: Error 400                                   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ 4. Validar Archivo                                               │  │
│  │    ├─ Size === 0? Error 400                                      │  │
│  │    ├─ Size > 25MB? Error 413                                     │  │
│  │    └─ ✓ Size válido                                              │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ 5. Validar Configuración                                         │  │
│  │    ├─ OPENAI_API_KEY configurada?                               │  │
│  │    └─ Si no: Error 500                                           │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ 6. TRANSCRIBIR CON REINTENTOS (3 intentos)                      │  │
│  │    └─ Llamar transcribeWithRetry()                               │  │
│  │                                                                   │  │
│  │    ┌────────────────────────────────────────────────────────┐  │  │
│  │    │ Para cada intento:                                     │  │  │
│  │    │ 1. Crear FormData para OpenAI                          │  │  │
│  │    │    ├─ file: audioFile                                  │  │  │
│  │    │    ├─ model: \"whisper-1\"                              │  │  │
│  │    │    └─ language: \"es\"                                  │  │  │
│  │    │ 2. POST a https://api.openai.com/v1/audio/transcriptions│  │  │
│  │    │ 3. Si ✓: Retornar text                                 │  │  │
│  │    │ 4. Si ✗: Esperar y reintentar                          │  │  │
│  │    │    ├─ Intento 1→2: espera 1s (2^0 * 1000)              │  │  │
│  │    │    ├─ Intento 2→3: espera 2s (2^1 * 1000)              │  │  │
│  │    │    └─ Intento 3→X: Fallar                              │  │  │
│  │    └────────────────────────────────────────────────────────┘  │  │
│  │                                                                   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ 7. Retornar Resultado                                            │  │
│  │    ├─ ✓ Éxito: { text: \"transcripción...\" } (200)           │  │
│  │    └─ ❌ Error: { error: \"mensaje\", details: \"...\" } (5xx) │  │
│  │                                                                   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## 📊 Estados y Transiciones

```
StallingsCapture Component States:

[Initial]
  ├─ teacherName: \"\"
  ├─ grade: \"\"
  ├─ group: \"\"
  ├─ snapshots: [\"\", \"\", ... \"\"] (10 vacíos)
  ├─ recordingIndex: null
  └─ isTranscribing: [false, false, ... false]

[User clicks Mic on Snapshot N]
  └─ recordingIndex: N
  └─ isRecording: true
  └─ Timer: 10 → 0 seconds

[Recording stops after 10 seconds]
  └─ recordingIndex: N (temporal)
  └─ isTranscribing[N]: true (show spinner)
  └─ Enviar blob a transcribeAudio()

[Transcription starts]
  └─ isTranscribing[N]: true (spinner)
  └─ Console: \"[Transcription] Intento 1/3\"

[Transcription success]
  └─ snapshots[N]: \"texto transcrito\"
  └─ isTranscribing[N]: false
  └─ recordingIndex: null
  └─ Toast: ✓

[Transcription fails after 3 attempts]
  └─ isTranscribing[N]: false
  └─ recordingIndex: null
  └─ Toast: ❌ Error específico
  └─ snapshots[N]: sin cambios (puede reintentar)

[All 10 snapshots filled]
  └─ canSubmit: true
  └─ Botón \"Analizar con IA\" habilitado

[Click \"Analizar con IA\"]
  └─ sessionStorage.setItem(\"stallingsData\", ...)
  └─ navigate(\"/stallings-report\")
```

