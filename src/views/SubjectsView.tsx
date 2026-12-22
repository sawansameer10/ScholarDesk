import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Download,
  FileText,
  MessageSquare,
  Search,
} from 'lucide-react';
import {
  CSE_PROGRAMME_ELECTIVES_III_YEAR,
  CSE_PROGRAMME_ELECTIVES_IV_YEAR,
  OFFICIAL_CSE_SCHEME_PDF,
} from '../data/curriculum';
import { api } from '../services/api';
import type { BranchKey, StudyMaterial, Subject } from '../types/portal';
import { getAvailableSemesters, getBranchLabel, getBranchShortLabel } from '../utils/sgpa';

interface SubjectsViewProps {
  defaultBranch: BranchKey;
  defaultSemester: number;
  selectedSubject: Subject | null;
  onSelectSubject: (subject: Subject | null) => void;
  onSelectMaterial: (material: StudyMaterial) => void;
  onAskAiForSubject: (subject: Subject, prompt?: string) => void;
  onBookmarkToggled: () => void;
}

const BRANCHES: BranchKey[] = ['FIRSTYEAR', 'CSE', 'ECE', 'MDS'];

export function SubjectsView({
  defaultBranch,
  defaultSemester,
  selectedSubject,
  onSelectSubject,
  onSelectMaterial,
  onAskAiForSubject,
  onBookmarkToggled,
}: SubjectsViewProps) {
  const [branch, setBranch] = useState<BranchKey>(defaultBranch);
  const [semester, setSemester] = useState<number>(defaultSemester);
  const [search, setSearch] = useState('');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  const [detailMaterials, setDetailMaterials] = useState<StudyMaterial[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [electiveYear, setElectiveYear] = useState<'III' | 'IV'>('III');

  const availableSemesters = getAvailableSemesters(branch);
  const activeSemester = availableSemesters.includes(semester) ? semester : availableSemesters[0];

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getSubjects({
        branch,
        semester: activeSemester,
        search: search.trim() || undefined,
      })
      .then((res) => {
        if (active) setSubjects(res.items);
      })
      .catch(() => {
        if (active) setSubjects([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [branch, activeSemester, search]);

  useEffect(() => {
    if (!selectedSubject) return;
    let active = true;
    setDetailLoading(true);
    api
      .getSubjectDetail(selectedSubject.id)
      .then((res) => {
        if (active) setDetailMaterials(res.materials);
      })
      .catch(() => {
        if (active) setDetailMaterials([]);
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSubject]);

  const handleToggleBookmark = async (mat: StudyMaterial) => {
    try {
      const res = await api.toggleBookmark(mat.id);
      setDetailMaterials((prev) =>
        prev.map((m) => (m.id === mat.id ? { ...m, isBookmarked: res.isBookmarked } : m))
      );
      onBookmarkToggled();
    } catch {
      // ignore silently
    }
  };

  if (selectedSubject) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectSubject(null)}
            className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--sd-text-secondary)] hover:text-[var(--sd-text)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Subjects
          </button>

          <button
            type="button"
            onClick={() =>
              onAskAiForSubject(
                selectedSubject,
                `Generate important semester exam questions for ${selectedSubject.name} covering all units.`
              )
            }
            className="sd-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-medium"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Generate Important Questions
          </button>
        </div>

        <header className="sd-card-lg p-6">
          <p className="text-xs font-mono tabular-nums text-[var(--sd-accent-text)]">
            {selectedSubject.code} · {getBranchLabel(selectedSubject.branch)} · Semester {selectedSubject.semester} ·{' '}
            {selectedSubject.credit} {selectedSubject.credit === 1 ? 'Credit' : 'Credits'}
            {selectedSubject.ltp ? ` · L-T-P ${selectedSubject.ltp}` : ''} · {selectedSubject.category}
          </p>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-[var(--sd-text)]">
            {selectedSubject.name}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--sd-text-muted)]">
            {selectedSubject.description}
          </p>
          {selectedSubject.note && (
            <p className="mt-2.5 text-xs text-[var(--sd-accent-text)] bg-[var(--sd-accent-soft)] px-3 py-1.5 rounded-[8px] inline-block">
              {selectedSubject.note}
            </p>
          )}
        </header>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Unit-wise Syllabus */}
          <section className="lg:col-span-7 space-y-3.5">
            <h2 className="text-[16px] font-semibold text-[var(--sd-text)]">
              Unit-wise Syllabus
            </h2>
            <div className="space-y-3">
              {selectedSubject.syllabus.map((unit) => (
                <div key={unit.unit} className="sd-card p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-mono font-medium text-[var(--sd-accent-text)]">
                        Unit {unit.unit}
                      </p>
                      <h3 className="text-[15px] font-semibold text-[var(--sd-text)] mt-0.5">
                        {unit.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAiForSubject(
                          selectedSubject,
                          `Explain Unit ${unit.unit}: ${unit.title} (${unit.topics.join(', ')}) in simple language for exam preparation.`
                        )
                      }
                      className="text-xs font-medium text-[var(--sd-accent-text)] hover:underline whitespace-nowrap shrink-0"
                    >
                      Explain with AI
                    </button>
                  </div>
                  <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[13px] text-[var(--sd-text-secondary)] list-disc pl-4">
                    {unit.topics.map((topic) => (
                      <li key={topic}>{topic}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Linked Resources */}
          <section className="lg:col-span-5 space-y-3.5">
            <h2 className="text-[16px] font-semibold text-[var(--sd-text)]">
              Linked Notes &amp; Papers ({detailMaterials.length})
            </h2>
            {detailLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 sd-card animate-pulse" />
                ))}
              </div>
            ) : detailMaterials.length === 0 ? (
              <div className="sd-card-lg p-7 text-center text-sm text-[var(--sd-text-muted)]">
                No materials uploaded specifically for this course yet. Use the Study Materials section to publish notes or PYQs.
              </div>
            ) : (
              <div className="sd-card-lg divide-y divide-[var(--sd-border)] overflow-hidden">
                {detailMaterials.map((mat) => (
                  <div
                    key={mat.id}
                    className="p-4 flex items-start justify-between gap-3 hover:bg-[var(--sd-surface-hover)] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectMaterial(mat)}
                      className="flex items-start gap-3 text-left min-w-0 flex-1"
                    >
                      <FileText className="w-4 h-4 text-[var(--sd-text-muted)] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-[var(--sd-text)] leading-snug">
                          {mat.title}
                        </p>
                        <p className="text-xs text-[var(--sd-text-muted)] mt-1">
                          {mat.resourceType} · {mat.unit === 0 ? 'All units' : `Unit ${mat.unit}`}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBookmark(mat)}
                      aria-label={mat.isBookmarked ? `Remove bookmark for ${mat.title}` : `Bookmark ${mat.title}`}
                      className="p-1.5 rounded-[8px] text-[var(--sd-text-muted)] hover:text-[var(--sd-accent)] hover:bg-[var(--sd-accent-soft)] shrink-0 transition-colors"
                    >
                      <Bookmark className={`w-4 h-4 ${mat.isBookmarked ? 'fill-current text-[var(--sd-accent)]' : ''}`} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  const totalCredits = subjects.reduce((acc, s) => acc + s.credit, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[var(--sd-text)]">
            Subjects &amp; Syllabus
          </h1>
          <p className="mt-1 text-sm text-[var(--sd-text-muted)]">
            Official MANIT 2024 scheme courses with course codes, L-T-P hours, credit weights, and unit-wise syllabus outlines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <span className="text-xs font-mono tabular-nums text-[var(--sd-text-muted)]">
            {subjects.length} subjects · {totalCredits} credits
          </span>
          {(branch === 'CSE' || branch === 'FIRSTYEAR') && (
            <a
              href={OFFICIAL_CSE_SCHEME_PDF}
              download="MANIT_BTech_CSE_Scheme_2024.pdf"
              className="sd-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[var(--sd-accent)]" />
              Download 2024 Scheme PDF
            </a>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-[var(--sd-surface-subtle)] border border-[var(--sd-border)]">
            {BRANCHES.map((b) => (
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
                className={`px-2.5 py-1.5 rounded-[7px] text-xs font-mono font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
                  activeSemester === sem
                    ? 'bg-[var(--sd-accent)] text-white shadow-xs'
                    : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]'
                }`}
              >
                S{sem}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[var(--sd-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter subjects or topics..."
            aria-label="Filter subjects"
            className="sd-input w-full pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Subject Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-40 sd-card animate-pulse" />
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <div className="sd-card-lg p-12 text-center">
          <p className="text-sm text-[var(--sd-text-muted)]">
            No subjects matched your filter. Try clearing the search term.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((sub, idx) => {
            const isViolet = idx % 3 === 1;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => onSelectSubject(sub)}
                className="sd-card sd-card-interactive group text-left p-5 flex flex-col justify-between min-h-[158px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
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
                    <span className="text-[11px] text-[var(--sd-text-muted)] font-mono tabular-nums">
                      {sub.code} · {sub.credit} Cr
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-[15px] font-semibold text-[var(--sd-text)] group-hover:text-[var(--sd-accent-text)] transition-colors leading-snug">
                    {sub.name}
                  </h3>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--sd-border)] flex items-center justify-between text-xs text-[var(--sd-text-muted)] gap-2">
                  <span className="truncate">
                    {sub.ltp ? `L-T-P ${sub.ltp} · ` : ''}
                    {sub.category}
                  </span>
                  <span className="text-[var(--sd-accent-text)] font-medium opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    Open →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Official Group-A Programme Electives Reference (from 2024 Scheme PDF p.9) */}
      {branch === 'CSE' && !loading && (
        <section className="sd-card-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--sd-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--sd-text)]">
                Programme Electives (Group – A)
              </h2>
              <p className="text-xs text-[var(--sd-text-muted)] mt-0.5">
                Official MANIT CSE 2024 Scheme elective list (3 credits each)
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-[10px] bg-[var(--sd-surface-subtle)] border border-[var(--sd-border)] self-start">
              <button
                type="button"
                onClick={() => setElectiveYear('III')}
                className={`px-3 py-1.5 rounded-[7px] text-xs font-medium transition-colors whitespace-nowrap ${
                  electiveYear === 'III'
                    ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs border border-[var(--sd-border)]'
                    : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]'
                }`}
              >
                III Year [1(A) &amp; 2(A)]
              </button>
              <button
                type="button"
                onClick={() => setElectiveYear('IV')}
                className={`px-3 py-1.5 rounded-[7px] text-xs font-medium transition-colors whitespace-nowrap ${
                  electiveYear === 'IV'
                    ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs border border-[var(--sd-border)]'
                    : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text)]'
                }`}
              >
                IV Year [3(A)–6(A)]
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-surface-subtle)]/60 text-xs text-[var(--sd-text-muted)]">
                  <th className="py-2.5 px-5 font-medium w-16">#</th>
                  <th className="py-2.5 px-4 font-medium w-36">Course Code</th>
                  <th className="py-2.5 px-4 font-medium">Subject Name</th>
                  <th className="py-2.5 px-5 font-medium text-right whitespace-nowrap">Slots</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sd-border)]">
                {(electiveYear === 'III'
                  ? CSE_PROGRAMME_ELECTIVES_III_YEAR
                  : CSE_PROGRAMME_ELECTIVES_IV_YEAR
                ).map((el, i) => (
                  <tr key={el.code} className="hover:bg-[var(--sd-surface-hover)] transition-colors">
                    <td className="py-2.5 px-5 text-xs font-mono tabular-nums text-[var(--sd-text-muted)]">
                      {i + 1}
                    </td>
                    <td className="py-2.5 px-4 text-xs font-mono tabular-nums font-medium text-[var(--sd-accent-text)] whitespace-nowrap">
                      {el.code}
                    </td>
                    <td className="py-2.5 px-4 text-[13.5px] text-[var(--sd-text)]">
                      {el.name}
                    </td>
                    <td className="py-2.5 px-5 text-xs font-mono text-[var(--sd-text-muted)] text-right whitespace-nowrap">
                      {el.slots}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
