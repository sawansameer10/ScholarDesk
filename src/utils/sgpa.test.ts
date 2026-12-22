import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCgpa,
  calculateSgpa,
  getAvailableSemesters,
  getBranchForSemester,
  getGradeLetter,
  requiredNextSgpa,
} from './sgpa';

test('getGradeLetter follows exact MANIT grade mapping', () => {
  assert.equal(getGradeLetter(10), 'A+');
  assert.equal(getGradeLetter(9), 'A');
  assert.equal(getGradeLetter(8), 'B+');
  assert.equal(getGradeLetter(7), 'B');
  assert.equal(getGradeLetter(6), 'C+');
  assert.equal(getGradeLetter(5), 'C');
  assert.equal(getGradeLetter(4), 'D');
  assert.equal(getGradeLetter(3), 'D');
  assert.equal(getGradeLetter(2), 'F');
  assert.equal(getGradeLetter(0), 'F');
  assert.equal(getGradeLetter(15), 'A+');
  assert.equal(getGradeLetter(-2), 'F');
});

test('calculateSgpa computes exact weighted average and equivalent credits', () => {
  const result = calculateSgpa([
    { id: '1', credit: 4, gradePoint: 10 },
    { id: '2', credit: 3, gradePoint: 9 },
    { id: '3', credit: 3, gradePoint: 8 },
    { id: '4', credit: 1, gradePoint: 2 },
  ]);

  assert.equal(result.totalCredits, 11);
  assert.equal(result.totalWeightedPoints, 40 + 27 + 24 + 2);
  assert.equal(result.formattedSgpa, '8.45');
  assert.equal(result.equivalentCredits, 9.3);
  assert.equal(result.passedCredits, 10);
  assert.equal(result.failedCount, 1);
});

test('calculateSgpa handles empty list safely', () => {
  const result = calculateSgpa([]);
  assert.equal(result.formattedSgpa, '0.00');
  assert.equal(result.totalCredits, 0);
  assert.equal(result.equivalentCredits, 0);
});

test('calculateCgpa computes credit-weighted cumulative GPA', () => {
  const summary = calculateCgpa([
    { sgpa: 8.5, totalCredits: 20 },
    { sgpa: 9.0, totalCredits: 20 },
    { sgpa: 8.0, totalCredits: 10 },
  ]);

  assert.equal(summary.semesterCount, 3);
  assert.equal(summary.totalCredits, 50);
  assert.equal(summary.formattedCgpa, '8.60');
});

test('semester and branch helpers route First Year correctly', () => {
  assert.deepEqual(getAvailableSemesters('FIRSTYEAR'), [1, 2]);
  assert.deepEqual(getAvailableSemesters('CSE'), [3, 4, 5, 6, 7, 8]);
  assert.equal(getBranchForSemester('CSE', 1), 'FIRSTYEAR');
  assert.equal(getBranchForSemester('FIRSTYEAR', 4), 'CSE');
  assert.equal(getBranchForSemester('MDS', 6), 'MDS');
});

test('requiredNextSgpa detects achievable and unachievable targets', () => {
  const ok = requiredNextSgpa(8.0, 40, 20, 8.5);
  assert.equal(ok.required, 9.5);
  assert.equal(ok.achievable, true);

  const hard = requiredNextSgpa(6.5, 60, 20, 9.0);
  assert.equal(hard.achievable, false);
});
