import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calculator,
  Clock,
  FileArchive,
  FileText,
  MessageSquare,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type { DashboardSummary, StudyMaterial, Subject } from '../types/portal';
import { getBranchLabel, getBranchShortLabel, sgpaStandingLabel } from '../utils/sgpa';

interface DashboardViewProps {
  data: DashboardSummary | null;
  loading: boolean;
  onNavigate: (tab: 'subjects' | 'materials' | 'pyqs' | 'assistant' | 'sgpa' | 'profile') => void;
  onSelectSubject: (subject: Subject) => void;
  onSelectMaterial: (material: StudyMaterial) => void;
  onOpenUpload: () => void;
}

export function DashboardView({
  data,
  loading,
  onNavigate,
  onSelectSubject,
  onSelectMaterial,
  onOpenUpload,
}: DashboardViewProps) {
  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-24 rounded-[16px] bg-[var(--sd-surface)] border border-[var(--sd-border)] animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-[14px] bg-[var(--sd-surface)] border border-[var(--sd-border)] animate-pulse"
            />
          ))}
        </div>
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 rounded-[16px] bg-[var(--sd-surface)] border border-[var(--sd-border)] animate-pulse" />
          <div className="lg:col-span-4 h-80 rounded-[16px] bg-[var(--sd-surface)] border border-[var(--sd-border)] animate-pulse" />
        </div>
      </div>
    );
  }

  const { user, semesterSubjects, recentMaterials, recentlyViewed, savedGpas } = data;
  const firstName = user.name.split(' ')[0] || user.name;
  const semesterCredits = semesterSubjects.reduce((sum, s) => sum + s.credit, 0);
  const progressRatio =
    data.materialsCount > 0
      ? Math.min(100, Math.round((data.completedMaterialsCount / Math.max(6, semesterSubjects.length)) * 100))
      : 0;

  return (
    <div className="space-y-7 min-w-0">
      {/* Clean Notion / Linear Welcome Section */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-1">
        <div>
          <p className="text-xs font-medium text-[var(--sd-accent-text)]">
            {getBranchLabel(user.branch)} · Semester {user.semester} · {semesterCredits} Credits
          </p>
          <h1 className="mt-1.5 text-[28px] sm:text-[30px] font-semibold tracking-[-0.03em] text-[var(--sd-text)] leading-tight">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-[var(--sd-text-muted)] max-w-xl">
            Pick up where you left off across your semester subjects, saved study notes, and previous year papers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenUpload}
            className="sd-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-medium whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--sd-text-muted)]" />
            Upload Notes
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="sd-btn-primary inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium whitespace-nowrap"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Ask a Doubt
          </button>
        </div>
      </section>

      {/* 4-Card Academic Progress Overview */}
      <section aria-label="Academic progress overview" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="sd-card p-3.5 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-medium text-[var(--sd-text-muted)]">Cumulative GPA</p>
            <div className="w-7 h-7 rounded-[8px] bg-[var(--sd-accent-soft)] flex items-center justify-center shrink-0">
              <TrendingUp className="w-3.5 h-3.5 text-[var(--sd-accent)]" />
            </div>
          </div>
          <p className="mt-2.5 sm:mt-3 text-[24px] sm:text-[28px] font-semibold font-mono tabular-nums tracking-[-0.02em] text-[var(--sd-text)] leading-none">
            {data.cgpa > 0 ? data.cgpa.toFixed(2) : '—'}
          </p>
          <p className="mt-2 text-[11px] sm:text-xs text-[var(--sd-text-muted)] leading-snug">
            {data.cgpa > 0 ? sgpaStandingLabel(data.cgpa) : 'Add semesters in SGPA tab'}
          </p>
        </div>

        <div className="sd-card p-3.5 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-medium text-[var(--sd-text-muted)]">Semester Load</p>
            <div className="w-7 h-7 rounded-[8px] bg-[var(--sd-violet-soft)] flex items-center justify-center shrink-0">
              <BookOpen className="w-3.5 h-3.5 text-[var(--sd-violet)]" />
            </div>
          </div>
          <p className="mt-2.5 sm:mt-3 text-[24px] sm:text-[28px] font-semibold font-mono tabular-nums tracking-[-0.02em] text-[var(--sd-text)] leading-none">
            {semesterSubjects.length}
          </p>
          <p className="mt-2 text-[11px] sm:text-xs text-[var(--sd-text-muted)] font-mono tabular-nums leading-snug">
            {semesterCredits} credits total
          </p>
        </div>

        <div className="sd-card p-3.5 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-medium text-[var(--sd-text-muted)]">Bookmarked</p>
            <div className="w-7 h-7 rounded-[8px] bg-[var(--sd-accent-soft)] flex items-center justify-center shrink-0">
              <Bookmark className="w-3.5 h-3.5 text-[var(--sd-accent)]" />
            </div>
          </div>
          <p className="mt-2.5 sm:mt-3 text-[24px] sm:text-[28px] font-semibold font-mono tabular-nums tracking-[-0.02em] text-[var(--sd-text)] leading-none">
            {data.bookmarksCount}
          </p>
          <p className="mt-2 text-[11px] sm:text-xs text-[var(--sd-text-muted)] font-mono tabular-nums leading-snug">
            of {data.materialsCount} in library
          </p>
        </div>

        <div className="sd-card p-3.5 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-medium text-[var(--sd-text-muted)]">Revision</p>
            <span className="text-[11px] sm:text-xs font-mono tabular-nums font-medium text-[var(--sd-accent-text)] shrink-0">
              {progressRatio}%
            </span>
          </div>
          <p className="mt-2.5 sm:mt-3 text-[24px] sm:text-[28px] font-semibold font-mono tabular-nums tracking-[-0.02em] text-[var(--sd-text)] leading-none">
            {data.completedMaterialsCount}
          </p>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--sd-surface-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
              style={{ width: `${Math.max(4, progressRatio)}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] sm:text-xs text-[var(--sd-text-muted)] font-mono tabular-nums leading-snug">
            resources reviewed
          </p>
        </div>
      </section>

      {/* Main Split Workspace */}
      <div className="grid lg:grid-cols-12 gap-6 items-start min-w-0">
        {/* Left: Subject Cards Grid + SGPA Trajectory */}
        <section className="lg:col-span-8 space-y-6 min-w-0">
          <div className="space-y-3.5 min-w-0">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--sd-text)]">
                  Semester {user.semester} Subjects
                </h2>
                <p className="text-xs text-[var(--sd-text-muted)] mt-0.5 truncate">
                  {getBranchShortLabel(user.branch)} courses · Open any subject to browse unit syllabus and notes
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('subjects')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sd-accent-text)] hover:underline whitespace-nowrap shrink-0"
              >
                View all
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5 min-w-0">
              {semesterSubjects.slice(0, 6).map((subject, idx) => {
                const isViolet = idx % 2 === 1;
                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => onSelectSubject(subject)}
                    className="sd-card sd-card-interactive p-4 text-left flex flex-col justify-between min-h-[120px] min-w-0 w-full group"
                  >
                    <div className="flex items-start justify-between gap-3 w-full min-w-0">
                      <div
                        className={`w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 ${
                          isViolet ? 'bg-[var(--sd-violet-soft)]' : 'bg-[var(--sd-accent-soft)]'
                        }`}
                      >
                        <BookOpen
                          className={`w-4 h-4 ${
                            isViolet ? 'text-[var(--sd-violet)]' : 'text-[var(--sd-accent)]'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-[var(--sd-text-muted)] whitespace-nowrap shrink-0">
                        {subject.code} · {subject.credit} Cr
                      </span>
                    </div>

                    <div className="mt-3">
                      <h3 className="text-[14px] font-semibold text-[var(--sd-text)] group-hover:text-[var(--sd-accent-text)] transition-colors leading-snug line-clamp-1">
                        {subject.name}
                      </h3>
                      <p className="mt-1 text-xs text-[var(--sd-text-muted)]">
                        {subject.category} · {subject.syllabus.length} syllabus units
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Saved SGPA Trajectory */}
          {savedGpas.length > 0 && (
            <div className="sd-card-lg p-5">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="text-[15px] font-semibold text-[var(--sd-text)]">
                    Semester SGPA Progress
                  </h3>
                  <p className="text-xs text-[var(--sd-text-muted)] mt-0.5">
                    Target SGPA: <span className="font-mono tabular-nums font-medium text-[var(--sd-text-secondary)]">{user.targetSgpa.toFixed(2)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('sgpa')}
                  className="sd-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
                >
                  <Calculator className="w-3.5 h-3.5 text-[var(--sd-accent)]" />
                  Open Calculator
                </button>
              </div>
              <div className="flex items-end gap-4 sm:gap-6 h-32 pt-2 px-1">
                {savedGpas.map((entry) => {
                  const pct = Math.max(18, Math.min(100, (entry.sgpa / 10) * 100));
                  return (
                    <div key={entry.id} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
                      <span className="text-xs font-mono tabular-nums font-semibold text-[var(--sd-text)]">
                        {entry.sgpa.toFixed(2)}
                      </span>
                      <div className="w-full max-w-[56px] h-20 bg-[var(--sd-surface-subtle)] rounded-[8px] overflow-hidden flex items-end border border-[var(--sd-border)]">
                        <div
                          className="w-full bg-indigo-600 dark:bg-indigo-500 rounded-[6px] transition-all duration-300"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-[var(--sd-text-muted)]">
                        Sem {entry.semester}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Right: Recent Resources, PYQs Shortcut, Recently Viewed */}
        <aside className="lg:col-span-4 space-y-5 min-w-0">
          {/* Quick PYQ Access Card */}
          <button
            type="button"
            onClick={() => onNavigate('pyqs')}
            className="sd-card sd-card-interactive w-full p-4 flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-[10px] bg-[var(--sd-violet-soft)] flex items-center justify-center shrink-0">
                <FileArchive className="w-4 h-4 text-[var(--sd-violet)]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--sd-text)]">PYQ Question Bank</p>
                <p className="text-xs text-[var(--sd-text-muted)] truncate">Past end-semester exam papers</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[var(--sd-text-muted)] shrink-0" />
          </button>

          {/* Recent Study Materials */}
          <section className="sd-card-lg overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[var(--sd-border)] flex items-center justify-between">
              <h2 className="text-[14px] font-semibold text-[var(--sd-text)]">
                Recent Resources
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('materials')}
                className="text-xs font-medium text-[var(--sd-accent-text)] hover:underline"
              >
                Browse all
              </button>
            </div>
            <div className="divide-y divide-[var(--sd-border)]">
              {recentMaterials.map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => onSelectMaterial(mat)}
                  className="w-full px-4 py-3 text-left hover:bg-[var(--sd-surface-hover)] transition-colors flex items-start gap-3"
                >
                  <FileText className="w-4 h-4 text-[var(--sd-text-muted)] shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-[var(--sd-text)] line-clamp-1">
                      {mat.title}
                    </p>
                    <p className="text-[11px] text-[var(--sd-text-muted)] mt-0.5 truncate">
                      {mat.resourceType} · {mat.subjectName} · {mat.unit === 0 ? 'Full' : `Unit ${mat.unit}`}
                    </p>
                  </div>
                  {mat.isBookmarked && (
                    <Bookmark className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 fill-current shrink-0 mt-1" />
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* Recently Viewed */}
          <section className="sd-card-lg overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[var(--sd-border)] flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[var(--sd-text-muted)]" />
              <h2 className="text-[14px] font-semibold text-[var(--sd-text)]">
                Recently Viewed
              </h2>
            </div>
            {recentlyViewed.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--sd-text-muted)]">
                Open any note, PYQ, or reference guide to keep it handy here for quick revision.
              </div>
            ) : (
              <div className="divide-y divide-[var(--sd-border)]">
                {recentlyViewed.map((mat) => (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => onSelectMaterial(mat)}
                    className="w-full px-4 py-3 text-left hover:bg-[var(--sd-surface-hover)] transition-colors"
                  >
                    <p className="text-[13px] font-medium text-[var(--sd-text)] truncate">
                      {mat.title}
                    </p>
                    <p className="text-[11px] text-[var(--sd-text-muted)] mt-0.5 font-mono tabular-nums">
                      {mat.subjectCode} · {mat.resourceType}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
