# ✅ CHECKLIST DE VERIFICACIÓN

## Pre-Deployment

### Código
- [ ] Sin errores de compilación TypeScript
- [ ] ESLint pasa sin warnings críticos
- [ ] Console sin logs de error en modo desarrollo
- [ ] Variables de entorno configuradas:
  - [ ] `VITE_SUPABASE_URL`
  - [ ] `VITE_SUPABASE_PUBLISHABLE_KEY`
  - [ ] `OPENAI_API_KEY` (en Supabase secrets)

### Funcionalidad
- [ ] Grabación de audio funciona en Chrome/Edge
- [ ] Grabación de audio funciona en Firefox
- [ ] Grabación de audio funciona en Safari
- [ ] Transcripción éxitosa en 1er intento
- [ ] Reintentos funcionan en conexión lenta
- [ ] Errores específicos se muestran correctamente
- [ ] 10 instantáneas se completan sin problemas
- [ ] Análisis IA se ejecuta después

### Performance
- [ ] No hay memory leaks (abrir DevTools)
- [ ] UI no se congela durante transcripción
- [ ] Tiempos de respuesta razonables (<10s)
- [ ] FormData se envía correctamente

### Browser Compatibility
- [ ] Chrome ≥ 90
- [ ] Firefox ≥ 88
- [ ] Safari ≥ 14
- [ ] Edge ≥ 90

---

## Testing Manual - Escenarios Normales

### Escenario 1: Flujo Completo
```
[ ] 1. Ir a /dashboard
[ ] 2. Seleccionar "Observación Stallings"
[ ] 3. Completar nombre, grado, grupo
[ ] 4. Grabar todas las 10 instantáneas (reales)
[ ] 5. Verificar contador: 10/10
[ ] 6. Presionar \"Analizar con IA\"
[ ] 7. Ver reporte generado
```

### Escenario 2: Reintentos (Simular Fallo)
```
[ ] 1. DevTools → Network → Throttle: Slow 3G
[ ] 2. Grabar audio
[ ] 3. Observar reintentos en console
[ ] 4. Eventually completarse o fallar con mensaje claro
[ ] 5. Console muestra: [Transcription] Intento X/3
```

### Escenario 3: Múltiples Intentos Rápidos
```
[ ] 1. Grabar Snapshot 1
[ ] 2. Mientras transcribe, intentar grabar Snapshot 2
[ ] 3. Verificar que solo se procesa Snapshot 1
[ ] 4. Luego Snapshot 2 se procesa
[ ] 5. Toast muestra orden correcto
```

### Escenario 4: Validaciones
```
[ ] 1. Intentar grabar sin completar nombre → Error
[ ] 2. Intentar analizar sin 10/10 → Error
[ ] 3. Presionar grabar 2x rápido → Solo uno activo
[ ] 4. Audio vacío (aceptar permisos pero no hablar) → Reintentable
```

---

## Testing Manual - Casos Edge

### Caso 1: Sin Permiso de Micrófono
```
[ ] 1. Browser prompts por microphone
[ ] 2. Denegar permiso (\"Block\")
[ ] 3. Presionar Grabar
✓ Resultado: Toast específico \"Permiso de micrófono denegado\"
```

### Caso 2: Micrófono No Disponible
```
[ ] 1. Desconectar micrófono (si es USB)
[ ] O ejecutar con: --disable-features=MediaStreamTrack
[ ] 2. Presionar Grabar
✓ Resultado: Toast \"No se encontró micrófono\"
```

### Caso 3: Conexión Lenta
```
[ ] 1. DevTools → Network → Fast 3G
[ ] 2. Grabar varios audios en secuencia
[ ] 3. Observar reintentos
✓ Resultado: Finalmente éxito o error claro después de 3x
```

### Caso 4: Conexión Interrumpida
```
[ ] 1. Presionar Grabar
[ ] 2. Mientras transcribe, desconectar internet
[ ] 3. Volver a conectar (dentro de 6 segundos)
✓ Resultado: Reintenta y eventualmente éxito o error
```

### Caso 5: Audio Muy Corto
```
[ ] 1. Presionar Grabar
[ ] 2. Soltar inmediatamente (<1s)
✓ Resultado: Se envía igual, transcribe o dice vacío
```

### Caso 6: Audio muy largo (9+ segundos)
```
[ ] 1. Presionar Grabar
[ ] 2. Dejar grabar los 10 segundos completos
[ ] 3. Detenerse solo o timeout automático
✓ Resultado: Se envía completo, se transcriba correctamente
```

---

## Testing Dev Tools

### Console Check
```javascript
// En browser console, ejecutar:

// 1. Ver MIME type detectado
console.log(\"Búsca logs: [AudioRecorder] MIME type\");

// 2. Ver intentos de transcripción
console.log(\"Busca logs: [Transcription] Intento\");

// 3. Ver errores (si los hay)
console.error(\"Busca logs: Error\");

// 4. Ver tamaños de audio
console.log(\"Búsca logs: Audio grabado\");
```

### Network Tab Check
```
1. DevTools → Network
2. Filtrar por \"transcribe\"
3. Hacer grabación
4. Verificar:
   [ ] Method: POST ✓
   [ ] URL: .../functions/v1/transcribe ✓
   [ ] Headers: Authorization Bearer ✓
   [ ] Response 200 ✓
   [ ] Response: { text: \"...\" } ✓
```

### Memory Check
```
1. DevTools → Memory
2. Tomar snapshot inicial
3. Hacer 5 grabaciones + transcripciones
4. Tomar snapshot final
5. Comparar: No debe crecer mucho (< 10MB diferencia)
```

---

## Rollback Plan

Si algo falla en producción:

### Opción 1: Revertir cambios
```bash
git revert <commit-hash>
```

### Opción 2: Deshabilitar transcripción
```typescript
// En StallingsCapture.tsx, reemplazar handleTranscription con:
const handleTranscription = async (index: number) => {
  toast.info(\"Modo manual: escribe la observación\");
};
```

### Opción 3: Usar versión anterior de Supabase Function
```bash
# Revertir en Supabase dashboard o:
git checkout HEAD~1 supabase/functions/transcribe/index.ts
supabase functions deploy transcribe
```

---

## Monitoreo Post-Deployment

### Métricas para Seguir
- [ ] Tasa de éxito de transcripción (objetivo: >95%)
- [ ] Promedio de intentos hasta éxito (objetivo: <1.5)
- [ ] Tiempo promedio de transcripción (objetivo: <8s)
- [ ] Errores reportados vs. sesiones (ratio)
- [ ] User feedback en Stallings reports

### Logs a Monitorear
```
Alertar si:
- Muchos \"INTENTO 3/3\" (falla después de reintentos)
- Muchos \"Error al transcribir\". (error no específico)
- Request timeout frecuentes
- OPENAI_API_KEY errors (quota límite)
```

### User Support Cases
```
Si usuario reporta:
- \"No transcribe\" → Revisar console logs
- \"Tarda mucho\" → Revisar throttling, Network
- \"Denegado permiso\" → Instruir re-allow en browser
- \"Micrófono no funciona\" → Verifi compatibilidad MIME
```

---

## Sign-Off

- [ ] QA verifica todos los checklists
- [ ] Tech Lead revisa código
- [ ] Product Owner acepta funcionalidad
- [ ] DevOps aprueba deployment
- [ ] Documentación completa y actualizada

**Aprobado por:**
- Name: _________________ Date: _____
- Name: _________________ Date: _____

