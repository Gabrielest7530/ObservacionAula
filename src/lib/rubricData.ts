export interface RubricLevel {
  level: number;
  title: string;
  description: string;
}

export interface RubricIndicator {
  id: string;
  name: string;
  levels: RubricLevel[];
}

export const rubricIndicators: RubricIndicator[] = [
  {
    id: "metodologia",
    name: "Metodología Sociocrítica",
    levels: [
      { level: 1, title: "Tradicional/Pasiva", description: "Dictado/copia." },
      { level: 2, title: "Proyectos fragmentados", description: "Manualidades sin rigor." },
      { level: 3, title: "Metodología Activa", description: "Fases claras de ABP/STEAM/AS." },
      { level: 4, title: "Co-Diseño Situado", description: "Los alumnos lideran y proponen soluciones reales." },
    ],
  },
  {
    id: "coherencia",
    name: "Coherencia con Proyecto y LTG",
    levels: [
      { level: 1, title: "Actividades aisladas", description: "Sin uso del Libro de Texto." },
      { level: 2, title: "Uso mecánico", description: "Uso descontextualizado del Libro de Texto." },
      { level: 3, title: "Alineación total", description: "Entre propósito, proyecto y Libros de Texto." },
      { level: 4, title: "Investigación transformadora", description: "Los alumnos usan el LTG como base para investigar y transformar su entorno." },
    ],
  },
  {
    id: "evaluacion",
    name: "Evaluación Formativa",
    levels: [
      { level: 1, title: "Inexistente", description: "Solo control disciplinario." },
      { level: 2, title: "Calificación administrativa", description: "Sellos/firmas sin feedback." },
      { level: 3, title: "Instrumentos formativos", description: "Rúbricas/listas para retroalimentar el proceso." },
      { level: 4, title: "Auto y coevaluación", description: "Sistemática por parte de los alumnos." },
    ],
  },
  {
    id: "inclusion",
    name: "Ajustes para Rezago e Inclusión",
    levels: [
      { level: 1, title: "Se ignora al alumno", description: "Con rezago o realiza la misma tarea sin éxito." },
      { level: 2, title: "Tareas simplificadas", description: "En cantidad, pero no en estrategia pedagógica." },
      { level: 3, title: "Andamiajes específicos", description: "Apoyos para garantizar la participación." },
      { level: 4, title: "Comunidad de apoyo", description: "El grupo atiende el rezago orgánicamente." },
    ],
  },
  {
    id: "organizacion",
    name: "Organización y Material Concreto",
    levels: [
      { level: 1, title: "Filas rígidas", description: "Sin material manipulable." },
      { level: 2, title: "Material sin guía", description: "Se usa de forma desordenada." },
      { level: 3, title: "Comunidades/pares", description: "Uso efectivo de material concreto." },
      { level: 4, title: "Autogestión", description: "Los estudiantes gestionan espacio y materiales." },
    ],
  },
  {
    id: "error",
    name: "Gestión del Error y Pensamiento Crítico",
    levels: [
      { level: 1, title: "Error castigado", description: "Búsqueda de respuesta única." },
      { level: 2, title: "Corrección rápida", description: "Sin espacio a la reflexión." },
      { level: 3, title: "Análisis colectivo", description: "El error se usa como ejemplo de análisis." },
      { level: 4, title: "Debate y propuestas", description: "Los alumnos debaten y proponen soluciones creativas." },
    ],
  },
];
