export interface StallingsSummary {
  academicPercent: number;
  nonAcademicPercent: number;
  activeInstructionPercent: number;
  passiveInstructionPercent: number;
  wholeGroupPercent: number;
  materialUsagePercent: number;
  uninvolvedSnapshots: number;
}

export interface StallingsSuggestions {
  immediate: string[];
  didactic: string[];
  professional: string[];
}

export interface SnapshotDetail {
  number: number;
  activityType: string;
  isAcademic: boolean;
  instructionType: string;
  involvementLevel: string;
  materialUsed: string;
  groupSize: string;
}

export interface StallingsAnalysis {
  summary: StallingsSummary;
  timeAnalysis: string;
  studentInvolvement: string;
  materialUsage: string;
  goodPractices: string[];
  suggestions: StallingsSuggestions;
  snapshotDetails: SnapshotDetail[];
}
