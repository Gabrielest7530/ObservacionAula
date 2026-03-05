export interface VisitConfig {
  teacherName: string;
  grade: string;
  group: string;
  startTime: Date | null;
  endTime: Date | null;
  duration: number; // in minutes
}

export interface RubricSelection {
  [indicatorId: string]: number; // level 1-4
}

export interface AISuggestion {
  indicatorId: string;
  indicatorName: string;
  level: number;
  message: string;
  type: "improvement" | "congratulation";
}

export interface EvaluationReport {
  visit: VisitConfig;
  selections: RubricSelection;
  suggestions: AISuggestion[];
  generatedAt: Date;
}
