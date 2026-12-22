export type BranchKey = 'FIRSTYEAR' | 'CSE' | 'ECE' | 'MDS';

export type ResourceType =
  | 'Notes'
  | 'PDF'
  | 'Important Questions'
  | 'PYQ'
  | 'Syllabus'
  | 'Reference Book'
  | 'Video Lecture';

export type SubjectCategory = 'Theory' | 'Lab' | 'Project' | 'Elective' | 'Training';

export type AssistantMode =
  | 'general'
  | 'summarize'
  | 'explain'
  | 'solve_pyq'
  | 'important_questions';

export interface SyllabusUnit {
  unit: number;
  title: string;
  topics: string[];
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  branch: BranchKey;
  semester: number;
  credit: number;
  ltp?: string;
  note?: string;
  category: SubjectCategory;
  description: string;
  syllabus: SyllabusUnit[];
}

export interface ProgrammeElective {
  code: string;
  name: string;
  year: 'III Year' | 'IV Year';
  slots: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  semester: number;
  branch: BranchKey;
  targetSgpa: number;
  avatarUrl?: string;
  createdAt: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  branch: BranchKey;
  semester: number;
  unit: number;
  resourceType: ResourceType;
  fileUrl: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  externalUrl?: string;
  uploadedByName: string;
  uploadedById?: string;
  downloads: number;
  createdAt: string;
  isBookmarked?: boolean;
}

export interface ChatAttachmentMeta {
  name: string;
  mimeType: string;
  size: number;
}

export interface ChatMessage {
  id: string;
  userId: string;
  sessionId: string;
  question: string;
  response: string;
  mode: AssistantMode;
  subjectContext?: string;
  attachment?: ChatAttachmentMeta;
  isAcademic: boolean;
  timestamp: string;
}

export interface SavedSemesterGpa {
  id: string;
  userId: string;
  branch: BranchKey;
  semester: number;
  sgpa: number;
  earnedCredits: number;
  totalCredits: number;
  grades: Record<string, number>;
  updatedAt: string;
}

export interface DashboardSummary {
  user: User;
  totalSubjects: number;
  semesterSubjects: Subject[];
  recentMaterials: StudyMaterial[];
  recentlyViewed: StudyMaterial[];
  bookmarksCount: number;
  materialsCount: number;
  completedMaterialsCount: number;
  chatCount: number;
  savedGpas: SavedSemesterGpa[];
  cgpa: number;
  totalEarnedCredits: number;
  totalRegisteredCredits: number;
}

export interface PaginatedMaterialsResponse {
  items: StudyMaterial[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
