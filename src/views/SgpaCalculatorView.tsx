import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Save, Trash2 } from 'lucide-react';
import { getSubjectsForBranchAndSemester } from '../data/curriculum';
import { api } from '../services/api';
import type { BranchKey, SavedSemesterGpa } from '../types/portal';
import {
  calculateCgpa,
  calculateSgpa,
  getAvailableSemesters,
  getBranchLabel,
  getBranchShortLabel,
  GRADE_LABELS,
  QUICK_GRADE_OPTIONS,
  requiredNextSgpa,
  sgpaStandingLabel,
} from '../utils/sgpa';

interface SgpaCalculatorViewProps {
  defaultBranch: BranchKey;
  defaultSemester: number;
  targetCgpa: number;
  onGpaSaved: () => void;
}

const BRANCH_LIST: BranchKey[] = ['FIRSTYEAR', 'CSE', 'ECE', 'MDS'];

export function SgpaCalculatorView({
  defaultBranch,
  defaultSemester,
  targetCgpa,
  onGpaSaved,
}: SgpaCalculatorViewProps) {
  const [branch, setBranch] = useState<BranchKey>(defaultBranch);
  const [semester, setSemester] = useState<number>(defaultSemester);
  const [grades, setGrades] = useState<Record<string, number>>({});
  const [savedGpas, setSavedGpas] = useState<SavedSemesterGpa[]>([]);
  const [goalCgpa, setGoalCgpa] = useState<number>(targetCgpa || 8.5);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const availableSemesters = useMemo(() => getAvailableSemesters(branch), [branch]);
  const activeSemester = availableSemesters.includes(semester) ? semester : availableSemesters[0];

  const subjects = useMemo(
    () => getSubjectsForBranchAndSemester(branch, activeSemester),
    [branch, activeSemester]
  );

  useEffect(() => {
    api
      .getSavedGpas()
      .then((res) => setSavedGpas(res.items))
      .catch(() => setSavedGpas([]));
  }, []);

  useEffect(() => {
    const match = savedGpas.find((g) => g.branch === branch && g.semester === activeSemester);
    const next: Record<string, number> = {};
    for (const sub of subjects) {
      next[sub.id] = match?.grades?.[sub.id] ?? 10;
    }
    setGrades(next);
    setFeedback('');
  }, [branch, activeSemester, subjects, savedGpas]);

  const sgpaResult = useMemo(
    () =>
      calculateSgpa(
        subjects.map((s) => ({
          id: s.id,
          credit: s.credit,
          gradePoint: grades[s.id] ?? 10,
        }))
      ),
    [subjects, grades]
  );

  const cgpaSummary = useMemo(() => calculateCgpa(savedGpas), [savedGpas]);

  const projection = useMemo(() => {
    const otherSems = savedGpas.filter(
      (g) => !(g.branch === branch && g.semester === activeSemester)
    );
    const otherSummary = calculateCgpa(otherSems);
    return requiredNextSgpa(
      otherSummary.cgpa,
      otherSummary.totalCredits,
      sgpaResult.totalCredits,
      goalCgpa
    );
  }, [savedGpas, branch, activeSemester, sgpaResult.totalCredits, goalCgpa]);

  const handleSetAll = (gp: number) => {
    const next: Record<string, number> = {};
    for (const sub of subjects) {
      next[sub.id] = gp;
    }
    setGrades(next);
  };

  const handleSave = async () => {
    setError('');
    setFeedback('');
    setSaving(true);
    try {
      const res = await api.saveSemesterGpa({
        branch,
        semester: activeSemester,
        sgpa: Number(sgpaResult.formattedSgpa),
        earnedCredits: sgpaResult.passedCredits,
        totalCredits: sgpaResult.totalCredits,
        grades,
      });
      setSavedGpas((prev) => {
        const filtered = prev.filter(
          (g) => g.id !== res.item.id && !(g.branch === res.item.branch && g.semester === res.item.semester)
        );
        return [...filtered, res.item].sort((a, b) => a.semester - b.semester);
      });
      setFeedback(`Saved ${getBranchShortLabel(branch)} Semester ${activeSemester} (${sgpaResult.formattedSgpa} SGPA).`);
      onGpaSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save SGPA entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await api.deleteSavedGpa(id);
      setSavedGpas((prev) => prev.filter((g) => g.id !== id));
      onGpaSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove saved entry.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[var(--sd-text)]">
            SGPA &amp; CGPA Calculator
          </h1>
          <p className="mt-1 text-sm text-[var(--sd-text-muted)]">
            Exact MANIT branch-wise subjects, credit weights, and 10-point grade scale (A+ = 10 to F = 0).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSetAll(10)}
            className="sd-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--sd-text-muted)]" />
            Reset to A+
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="sd-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-medium disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save to CGPA'}
          </button>
        </div>
      </div>

      {/* Summary Metric Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sd-card p-5">
          <p className="text-xs font-medium text-[var(--sd-text-muted)]">Calculated SGPA</p>
          <p
            data-testid="calculated-sgpa"
            className="mt-2.5 text-[28px] font-semibold font-mono tabular-nums tracking-[-0.02em] text-[var(--sd-accent)] leading-none"
          >
            {sgpaResult.formattedSgpa}
          </p>
          <p className="mt-2 text-xs text-[var(--sd-text-muted)]">
            {sgpaStandingLabel(sgpaResult.sgpa)}
          </p>
        </div>

        <div className="sd-card p-5">
          <p className="text-xs font-medium text-[var(--sd-text-muted)]">Weighted Credit Score</p>
          <p className="mt-2.5 text-[28px] font-semibold font-mono tabular-nums tracking-[-0.02em] text-[var(--sd-text)] leading-none">
            {sgpaResult.equivalentCredits.toFixed(1)}
            <span className="text-base font-normal text-[var(--sd-text-muted)]">/{sgpaResult.totalCredits}</span>
          </p>
          <p className="mt-2 text-xs text-[var(--sd-text-muted)] font-mono tabular-nums">
            {sgpaResult.totalWeightedPoints} total grade pts
          </p>
        </div>

        <div className="sd-card p-5">
          <p className="text-xs font-medium text-[var(--sd-text-muted)]">Saved CGPA</p>
          <p className="mt-2.5 text-[28px] font-semibold font-mono tabular-nums tracking-[-0.02em] text-[var(--sd-text)] leading-none">
            {cgpaSummary.totalCredits > 0 ? cgpaSummary.formattedCgpa : '—'}
          </p>
          <p className="mt-2 text-xs text-[var(--sd-text-muted)] font-mono tabular-nums">
            {cgpaSummary.semesterCount} semesters · {cgpaSummary.totalCredits} Cr
          </p>
        </div>

        <div className="sd-card p-5">
          <p className="text-xs font-medium text-[var(--sd-text-muted)]">Target CGPA Planner</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[28px] font-semibold font-mono tabular-nums tracking-[-0.02em] text-[var(--sd-text)] leading-none">
              {projection.achievable ? projection.required.toFixed(2) : '>10'}
            </span>
            <label htmlFor="goal-cgpa" className="inline-flex items-center gap-1 text-[11px] text-[var(--sd-text-muted)] shrink-0">
              <span>Goal</span>
              <input
                id="goal-cgpa"
                type="number"
                min="4"
                max="10"
                step="0.1"
                value={goalCgpa}
                onChange={(e) => setGoalCgpa(Math.max(4, Math.min(10, Number(e.target.value) || 8.5)))}
                className="sd-input w-14 px-1.5 py-0.5 text-xs font-mono tabular-nums"
              />
            </label>
          </div>
          <p className="mt-2 text-xs text-[var(--sd-text-muted)]">
            {projection.achievable
              ? `SGPA needed for ${goalCgpa.toFixed(1)} CGPA`
              : `Above 10.0 max for ${goalCgpa.toFixed(1)} CGPA`}
          </p>
        </div>
      </section>

      {feedback && (
        <div className="p-3 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-sm text-emerald-800 dark:text-emerald-300">
          {feedback}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-[10px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Branch & Semester Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[10px] bg-[var(--sd-surface-subtle)] border border-[var(--sd-border)]">
          {BRANCH_LIST.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setBranch(b);
                setSemester(getAvailableSemesters(b)[0]);
              }}
              className={`px-3 py-1.5 rounded-[7px] text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
                branch === b
                  ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs border border-[var(--sd-border)]'
                  : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text)] border border-transparent'
              }`}
            >
              {getBranchShortLabel(b)}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-[var(--sd-surface-subtle)] border border-[var(--sd-border)]">
          {availableSemesters.map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => setSemester(sem)}
              className={`px-3 py-1.5 rounded-[7px] text-xs font-mono font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
                activeSemester === sem
                  ? 'bg-[var(--sd-accent)] text-white shadow-xs'
                  : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]'
              }`}
            >
              Sem {sem}
            </button>
          ))}
        </div>
      </div>

      {/* Main Calculator Table + Side Breakdown */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 sd-card-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-surface-subtle)] text-[11px] font-medium text-[var(--sd-text-muted)]">
                  <th className="py-3 pl-5 pr-4">Subject</th>
                  <th className="py-3 px-4 w-56">Grade Point (0–10)</th>
                  <th className="py-3 px-3 text-center">Grade</th>
                  <th className="py-3 pl-3 pr-5 text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sd-border)]">
                {subjects.map((sub) => {
                  const gp = grades[sub.id] ?? 10;
                  return (
                    <tr key={sub.id} className="hover:bg-[var(--sd-surface-hover)] transition-colors">
                      <td className="py-3.5 pl-5 pr-4">
                        <p className="text-[13.5px] font-medium text-[var(--sd-text)]">
                          {sub.name}
                        </p>
                        <p className="text-[11px] font-mono text-[var(--sd-text-muted)] mt-0.5">
                          {sub.code} · {sub.category}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min={0}
                            max={10}
                            step={1}
                            value={gp}
                            aria-label={`Grade point for ${sub.name}`}
                            onChange={(e) =>
                              setGrades((prev) => ({ ...prev, [sub.id]: Number(e.target.value) }))
                            }
                            className="w-full accent-indigo-600 dark:accent-indigo-500 cursor-pointer"
                          />
                          <span className="text-xs font-mono tabular-nums font-semibold w-5 text-right text-[var(--sd-text)]">
                            {gp}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <select
                          aria-label={`Letter grade for ${sub.name}`}
                          value={gp}
                          onChange={(e) =>
                            setGrades((prev) => ({ ...prev, [sub.id]: Number(e.target.value) }))
                          }
                          className={`sd-input px-2 py-1 text-xs font-mono font-semibold ${
                            gp < 3 ? 'border-red-300 dark:border-red-800 text-red-600 dark:text-red-400' : ''
                          }`}
                        >
                          {QUICK_GRADE_OPTIONS.map((opt) => (
                            <option key={opt.point} value={opt.point}>
                              {opt.letter}
                            </option>
                          ))}
                          {gp === 3 && <option value={3}>D (3)</option>}
                          {gp === 2 && <option value={2}>F (2)</option>}
                          {gp === 1 && <option value={1}>F (1)</option>}
                        </select>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right text-sm font-mono tabular-nums font-medium text-[var(--sd-text-secondary)]">
                        {sub.credit}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3.5 border-t border-[var(--sd-border)] bg-[var(--sd-surface-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--sd-text-muted)]">
            <span>{getBranchLabel(branch)} · Semester {activeSemester}</span>
            <span className="font-mono tabular-nums">
              Passed Credits: {sgpaResult.passedCredits}/{sgpaResult.totalCredits}
              {sgpaResult.failedCount > 0 ? ` · Backlog subjects: ${sgpaResult.failedCount}` : ''}
            </span>
          </div>
        </div>

        {/* Grade Distribution & Saved History */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="sd-card-lg p-5 space-y-3.5">
            <h2 className="text-[14px] font-semibold text-[var(--sd-text)]">
              Grade Distribution
            </h2>
            <div className="space-y-2.5">
              {sgpaResult.distribution.map((bucket) => {
                const pct =
                  sgpaResult.totalCredits > 0
                    ? Math.round((bucket.credits / sgpaResult.totalCredits) * 100)
                    : 0;
                return (
                  <div key={bucket.letter} className="flex items-center gap-3 text-xs">
                    <span className="w-7 font-mono font-semibold text-[var(--sd-text-secondary)]">
                      {bucket.letter}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[var(--sd-surface-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          bucket.letter === 'F'
                            ? 'bg-red-500'
                            : bucket.letter === 'A+'
                            ? 'bg-indigo-600 dark:bg-indigo-500'
                            : 'bg-violet-500 dark:bg-violet-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-20 text-right font-mono tabular-nums text-[var(--sd-text-muted)] whitespace-nowrap shrink-0">
                      {bucket.count} · {bucket.credits} Cr
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="pt-2.5 border-t border-[var(--sd-border)] text-[11px] text-[var(--sd-text-muted)]">
              Scale: 10 A+ ({GRADE_LABELS['A+']}), 9 A, 8 B+, 7 B, 6 C+, 5 C, 4–3 D, 0–2 F.
            </p>
          </div>

          <div className="sd-card-lg p-5 space-y-3">
            <h2 className="text-[14px] font-semibold text-[var(--sd-text)]">
              Saved Semesters ({savedGpas.length})
            </h2>
            {savedGpas.length === 0 ? (
              <p className="text-xs text-[var(--sd-text-muted)]">
                Click "Save to CGPA" to store semesters and track your cumulative GPA across years.
              </p>
            ) : (
              <div className="divide-y divide-[var(--sd-border)]">
                {savedGpas.map((entry) => (
                  <div key={entry.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setBranch(entry.branch);
                        setSemester(entry.semester);
                      }}
                      className="text-left hover:text-[var(--sd-accent-text)] transition-colors"
                    >
                      <p className="font-medium text-[var(--sd-text)]">
                        {getBranchShortLabel(entry.branch)} · Semester {entry.semester}
                      </p>
                      <p className="text-[var(--sd-text-muted)] font-mono tabular-nums">
                        {entry.earnedCredits}/{entry.totalCredits} credits
                      </p>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums font-semibold text-[var(--sd-text)]">
                        {entry.sgpa.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSaved(entry.id)}
                        aria-label={`Remove saved semester ${entry.semester}`}
                        className="p-1 rounded-[6px] text-[var(--sd-text-muted)] hover:text-red-600 dark:hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
