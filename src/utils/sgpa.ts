import type { BranchKey, SavedSemesterGpa } from '../types/portal';

/**
 * Exact MANIT grade mapping from manitgpacalculator.netlify.app
 */
export const GRADE_MAP: Record<number, string> = {
  10: 'A+',
  9: 'A',
  8: 'B+',
  7: 'B',
  6: 'C+',
  5: 'C',
  4: 'D',
  3: 'D',
  2: 'F',
  1: 'F',
  0: 'F',
};

export const GRADE_LABELS: Record<string, string> = {
  'A+': 'Outstanding',
  A: 'Excellent',
  'B+': 'Very Good',
  B: 'Good',
  'C+': 'Above Average',
  C: 'Average',
  D: 'Pass',
  F: 'Fail',
};

export const QUICK_GRADE_OPTIONS: Array<{ letter: string; point: number }> = [
  { letter: 'A+', point: 10 },
  { letter: 'A', point: 9 },
  { letter: 'B+', point: 8 },
  { letter: 'B', point: 7 },
  { letter: 'C+', point: 6 },
  { letter: 'C', point: 5 },
  { letter: 'D', point: 4 },
  { letter: 'F', point: 0 },
];

export interface SubjectGradeInput {
  id: string;
  credit: number;
  gradePoint: number;
}

export interface SgpaResult {
  sgpa: number;
  formattedSgpa: string;
  totalWeightedPoints: number;
  totalCredits: number;
  /** Matches MANIT calculator weighted credit display: sum(gp * credit) / 10 */
  equivalentCredits: number;
  passedCredits: number;
  failedCount: number;
  distribution: Array<{ letter: string; count: number; credits: number }>;
}

export function clampGradePoint(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(10, Math.round(value)));
}

export function getGradeLetter(gradePoint: number): string {
  const gp = clampGradePoint(gradePoint);
  return GRADE_MAP[gp] ?? 'F';
}

export function calculateSgpa(rows: SubjectGradeInput[]): SgpaResult {
  let totalWeightedPoints = 0;
  let totalCredits = 0;
  let passedCredits = 0;
  let failedCount = 0;

  const bucketOrder = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'];
  const buckets = new Map<string, { count: number; credits: number }>();
  for (const letter of bucketOrder) {
    buckets.set(letter, { count: 0, credits: 0 });
  }

  for (const row of rows) {
    const credit = Number.isFinite(row.credit) && row.credit > 0 ? row.credit : 0;
    const gp = clampGradePoint(row.gradePoint);
    const letter = getGradeLetter(gp);

    totalWeightedPoints += gp * credit;
    totalCredits += credit;

    if (gp >= 3) {
      passedCredits += credit;
    } else {
      failedCount += 1;
    }

    const entry = buckets.get(letter);
    if (entry) {
      entry.count += 1;
      entry.credits += credit;
    }
  }

  const sgpa = totalCredits > 0 ? totalWeightedPoints / totalCredits : 0;
  return {
    sgpa: Number(sgpa.toFixed(4)),
    formattedSgpa: sgpa.toFixed(2),
    totalWeightedPoints,
    totalCredits,
    equivalentCredits: Number((totalWeightedPoints / 10).toFixed(2)),
    passedCredits,
    failedCount,
    distribution: bucketOrder.map((letter) => ({
      letter,
      count: buckets.get(letter)?.count ?? 0,
      credits: buckets.get(letter)?.credits ?? 0,
    })),
  };
}

export interface CgpaSummary {
  cgpa: number;
  formattedCgpa: string;
  totalCredits: number;
  totalWeightedPoints: number;
  semesterCount: number;
}

export function calculateCgpa(
  semesters: Array<Pick<SavedSemesterGpa, 'sgpa' | 'totalCredits'>>
): CgpaSummary {
  let totalWeightedPoints = 0;
  let totalCredits = 0;
  let semesterCount = 0;

  for (const sem of semesters) {
    if (!Number.isFinite(sem.totalCredits) || sem.totalCredits <= 0) continue;
    const validSgpa = Math.max(0, Math.min(10, Number(sem.sgpa) || 0));
    totalWeightedPoints += validSgpa * sem.totalCredits;
    totalCredits += sem.totalCredits;
    semesterCount += 1;
  }

  const cgpa = totalCredits > 0 ? totalWeightedPoints / totalCredits : 0;
  return {
    cgpa: Number(cgpa.toFixed(4)),
    formattedCgpa: cgpa.toFixed(2),
    totalCredits,
    totalWeightedPoints: Number(totalWeightedPoints.toFixed(2)),
    semesterCount,
  };
}

export function getBranchLabel(branch: BranchKey): string {
  switch (branch) {
    case 'FIRSTYEAR':
      return 'First Year (ALL)';
    case 'CSE':
      return 'Computer Science & Engineering';
    case 'ECE':
      return 'Electronics & Communication';
    case 'MDS':
      return 'Mathematics & Data Science';
  }
}

export function getBranchShortLabel(branch: BranchKey): string {
  return branch === 'FIRSTYEAR' ? 'First Year' : branch;
}

export function getAvailableSemesters(branch: BranchKey): number[] {
  return branch === 'FIRSTYEAR' ? [1, 2] : [3, 4, 5, 6, 7, 8];
}

export function getBranchForSemester(preferredBranch: BranchKey, semester: number): BranchKey {
  if (semester <= 2) return 'FIRSTYEAR';
  if (preferredBranch === 'FIRSTYEAR') return 'CSE';
  return preferredBranch;
}

export function sgpaStandingLabel(sgpa: number): string {
  if (sgpa >= 9.0) return 'Honors Distinction';
  if (sgpa >= 8.0) return 'First Class with Distinction';
  if (sgpa >= 7.0) return 'First Class';
  if (sgpa >= 6.0) return 'Second Class';
  if (sgpa >= 4.0) return 'Pass Standing';
  return 'Needs Attention';
}

export function requiredNextSgpa(
  currentCgpa: number,
  completedCredits: number,
  nextSemesterCredits: number,
  targetCgpa: number
): { required: number; achievable: boolean } {
  if (nextSemesterCredits <= 0) {
    return { required: 0, achievable: true };
  }
  const totalTargetPoints = targetCgpa * (completedCredits + nextSemesterCredits);
  const currentPoints = currentCgpa * completedCredits;
  const required = (totalTargetPoints - currentPoints) / nextSemesterCredits;
  return {
    required: Number(Math.max(0, required).toFixed(2)),
    achievable: required <= 10.0,
  };
}
