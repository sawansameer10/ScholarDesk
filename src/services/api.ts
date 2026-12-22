import type {
  AssistantMode,
  BranchKey,
  ChatMessage,
  DashboardSummary,
  PaginatedMaterialsResponse,
  ResourceType,
  SavedSemesterGpa,
  StudyMaterial,
  Subject,
  User,
} from '../types/portal';

let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'ScholarDesk');
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  /* Auth */
  register: (payload: {
    name: string;
    email: string;
    password: string;
    branch: BranchKey;
    semester: number;
  }) =>
    apiRequest<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    apiRequest<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    apiRequest<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  me: () => apiRequest<{ user: User }>('/api/auth/me'),

  session: () => apiRequest<{ user: User | null }>('/api/auth/session'),

  updateProfile: (payload: {
    name?: string;
    branch?: BranchKey;
    semester?: number;
    targetSgpa?: number;
  }) =>
    apiRequest<{ user: User }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  /* Dashboard */
  getDashboard: () => apiRequest<DashboardSummary>('/api/dashboard'),

  /* Subjects */
  getSubjects: (params: { branch?: BranchKey; semester?: number; search?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.branch) qs.set('branch', params.branch);
    if (params.semester) qs.set('semester', String(params.semester));
    if (params.search) qs.set('search', params.search);
    return apiRequest<{ items: Subject[]; total: number }>(`/api/subjects?${qs.toString()}`);
  },

  getSubjectDetail: (id: string) =>
    apiRequest<{ subject: Subject; materials: StudyMaterial[] }>(`/api/subjects/${encodeURIComponent(id)}`),

  /* Materials */
  getMaterials: (params: {
    branch?: BranchKey;
    semester?: number;
    subjectId?: string;
    unit?: number;
    resourceType?: ResourceType;
    search?: string;
    bookmarkedOnly?: boolean;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params.branch) qs.set('branch', params.branch);
    if (params.semester) qs.set('semester', String(params.semester));
    if (params.subjectId) qs.set('subjectId', params.subjectId);
    if (params.unit) qs.set('unit', String(params.unit));
    if (params.resourceType) qs.set('resourceType', params.resourceType);
    if (params.search) qs.set('search', params.search);
    if (params.bookmarkedOnly) qs.set('bookmarkedOnly', 'true');
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiRequest<PaginatedMaterialsResponse>(`/api/materials?${qs.toString()}`);
  },

  getMaterialDetail: (id: string) =>
    apiRequest<{ material: StudyMaterial & { contentText?: string } }>(
      `/api/materials/${encodeURIComponent(id)}`
    ),

  uploadMaterial: (formData: FormData) =>
    apiRequest<{ material: StudyMaterial }>('/api/materials', {
      method: 'POST',
      body: formData,
    }),

  deleteMaterial: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/materials/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  /* Bookmarks */
  toggleBookmark: (resourceId: string) =>
    apiRequest<{ resourceId: string; isBookmarked: boolean }>('/api/bookmarks/toggle', {
      method: 'POST',
      body: JSON.stringify({ resourceId }),
    }),

  /* Search */
  searchGlobal: (q: string) =>
    apiRequest<{ subjects: Subject[]; materials: StudyMaterial[] }>(
      `/api/search?q=${encodeURIComponent(q)}`
    ),

  /* SGPA / CGPA */
  getSavedGpas: () => apiRequest<{ items: SavedSemesterGpa[] }>('/api/gpa'),

  saveSemesterGpa: (payload: {
    branch: BranchKey;
    semester: number;
    sgpa: number;
    earnedCredits: number;
    totalCredits: number;
    grades: Record<string, number>;
  }) =>
    apiRequest<{ item: SavedSemesterGpa }>('/api/gpa', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteSavedGpa: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/gpa/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  /* AI Assistant */
  getChatHistory: () => apiRequest<{ items: ChatMessage[] }>('/api/ai/history'),

  clearChatHistory: () =>
    apiRequest<{ ok: boolean }>('/api/ai/history', {
      method: 'DELETE',
    }),

  askAssistant: (payload: {
    question: string;
    mode: AssistantMode;
    subjectContext?: string;
    attachment?: File | null;
  }) => {
    const fd = new FormData();
    fd.append('question', payload.question);
    fd.append('mode', payload.mode);
    if (payload.subjectContext) fd.append('subjectContext', payload.subjectContext);
    if (payload.attachment) fd.append('attachment', payload.attachment);
    return apiRequest<{ message: ChatMessage }>('/api/ai/ask', {
      method: 'POST',
      body: fd,
    });
  },
};
