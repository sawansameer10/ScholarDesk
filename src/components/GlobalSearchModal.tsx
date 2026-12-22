import { useEffect, useState } from 'react';
import { BookOpen, FileText, Search, X } from 'lucide-react';
import { api } from '../services/api';
import type { StudyMaterial, Subject } from '../types/portal';
import { getBranchShortLabel } from '../utils/sgpa';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectSubject: (subject: Subject) => void;
  onSelectMaterial: (material: StudyMaterial) => void;
}

export function GlobalSearchModal({
  open,
  onClose,
  onSelectSubject,
  onSelectMaterial,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setSubjects([]);
      setMaterials([]);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !query.trim()) {
      setSubjects([]);
      setMaterials([]);
      return;
    }
    const timer = window.setTimeout(() => {
      setLoading(true);
      api
        .searchGlobal(query.trim())
        .then((res) => {
          setSubjects(res.subjects);
          setMaterials(res.materials);
        })
        .catch(() => {
          setSubjects([]);
          setMaterials([]);
        })
        .finally(() => setLoading(false));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 pt-20 px-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-[16px] border border-[var(--sd-border)] bg-[var(--sd-surface)] overflow-hidden"
        style={{ boxShadow: 'var(--sd-shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--sd-border)]">
          <Search className="w-4 h-4 text-[var(--sd-accent)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subjects, notes, PYQs, syllabus, or important questions..."
            aria-label="Global search input"
            className="w-full bg-transparent text-sm text-[var(--sd-text)] placeholder:text-[var(--sd-text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-[8px] text-[var(--sd-text-muted)] hover:text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {!query.trim() ? (
            <div className="py-10 text-center text-sm text-[var(--sd-text-muted)]">
              Type a subject name, code, topic, or exam paper keyword to search across ScholarDesk.
            </div>
          ) : loading ? (
            <div className="space-y-2 p-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-[10px] bg-[var(--sd-surface-subtle)] animate-pulse" />
              ))}
            </div>
          ) : subjects.length === 0 && materials.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--sd-text-muted)]">
              No subjects or study materials matched "{query}".
            </div>
          ) : (
            <div className="space-y-5">
              {subjects.length > 0 && (
                <section>
                  <h3 className="px-2.5 pb-1.5 text-[11px] font-medium text-[var(--sd-text-muted)]">
                    Subjects ({subjects.length})
                  </h3>
                  <div className="divide-y divide-[var(--sd-border)]">
                    {subjects.map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          onSelectSubject(sub);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2.5 rounded-[10px] text-left hover:bg-[var(--sd-surface-hover)] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-7 h-7 rounded-[7px] bg-[var(--sd-accent-soft)] flex items-center justify-center shrink-0">
                            <BookOpen className="w-3.5 h-3.5 text-[var(--sd-accent)]" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--sd-text)] truncate">
                              {sub.name}
                            </p>
                            <p className="text-[11px] text-[var(--sd-text-muted)] font-mono tabular-nums">
                              {sub.code} · {getBranchShortLabel(sub.branch)} · Sem {sub.semester} · {sub.credit} Cr
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-[var(--sd-accent-text)] shrink-0">Open</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {materials.length > 0 && (
                <section>
                  <h3 className="px-2.5 pb-1.5 text-[11px] font-medium text-[var(--sd-text-muted)]">
                    Study Materials ({materials.length})
                  </h3>
                  <div className="divide-y divide-[var(--sd-border)]">
                    {materials.map((mat) => (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() => {
                          onSelectMaterial(mat);
                          onClose();
                        }}
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2.5 rounded-[10px] text-left hover:bg-[var(--sd-surface-hover)] transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className="w-4 h-4 text-[var(--sd-text-muted)] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--sd-text)] truncate">
                              {mat.title}
                            </p>
                            <p className="text-[11px] text-[var(--sd-text-muted)] truncate">
                              {mat.resourceType} · {mat.subjectName} · Sem {mat.semester}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-[var(--sd-accent-text)] shrink-0">View</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
