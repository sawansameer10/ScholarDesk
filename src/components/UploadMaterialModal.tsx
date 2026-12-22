import { useMemo, useState, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import { ALL_MANIT_SUBJECTS } from '../data/curriculum';
import { api } from '../services/api';
import type { BranchKey, ResourceType, StudyMaterial } from '../types/portal';
import { getAvailableSemesters, getBranchLabel } from '../utils/sgpa';

interface UploadMaterialModalProps {
  open: boolean;
  defaultBranch: BranchKey;
  defaultSemester: number;
  onClose: () => void;
  onUploaded: (material: StudyMaterial) => void;
}

const RESOURCE_TYPES: ResourceType[] = [
  'Notes',
  'PDF',
  'Important Questions',
  'PYQ',
  'Syllabus',
  'Reference Book',
  'Video Lecture',
];

export function UploadMaterialModal({
  open,
  defaultBranch,
  defaultSemester,
  onClose,
  onUploaded,
}: UploadMaterialModalProps) {
  const [branch, setBranch] = useState<BranchKey>(defaultBranch);
  const [semester, setSemester] = useState<number>(defaultSemester);
  const [subjectId, setSubjectId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState(1);
  const [resourceType, setResourceType] = useState<ResourceType>('Notes');
  const [externalUrl, setExternalUrl] = useState('');
  const [contentText, setContentText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const availableSemesters = useMemo(() => getAvailableSemesters(branch), [branch]);
  const subjects = useMemo(() => {
    const resolvedSem = availableSemesters.includes(semester) ? semester : availableSemesters[0];
    return ALL_MANIT_SUBJECTS.filter((s) => s.branch === branch && s.semester === resolvedSem);
  }, [branch, semester, availableSemesters]);

  const effectiveSubjectId = subjects.some((s) => s.id === subjectId)
    ? subjectId
    : subjects[0]?.id ?? '';

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 3) {
      setError('Please enter a descriptive title (at least 3 characters).');
      return;
    }
    if (!effectiveSubjectId) {
      setError('Please select a subject.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('description', description.trim());
      fd.append('subjectId', effectiveSubjectId);
      fd.append('unit', String(unit));
      fd.append('resourceType', resourceType);
      if (externalUrl.trim()) fd.append('externalUrl', externalUrl.trim());
      if (contentText.trim()) fd.append('contentText', contentText.trim());
      if (file) fd.append('file', file);

      const res = await api.uploadMaterial(fd);
      onUploaded(res.material);
      setTitle('');
      setDescription('');
      setExternalUrl('');
      setContentText('');
      setFile(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Upload study material"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-[16px] border border-[var(--sd-border)] bg-[var(--sd-surface)] overflow-hidden max-h-[90vh] flex flex-col"
        style={{ boxShadow: 'var(--sd-shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--sd-border)]">
          <h2 className="text-[16px] font-semibold text-[var(--sd-text)]">
            Upload Study Material
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload modal"
            className="p-1.5 rounded-[8px] text-[var(--sd-text-muted)] hover:text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="p-3 rounded-[10px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-sm">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="mat-title" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
              Resource Title
            </label>
            <input
              id="mat-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Unit 2 Graph Algorithms Revision Sheet"
              className="sd-input w-full px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="mat-branch" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                Branch
              </label>
              <select
                id="mat-branch"
                value={branch}
                onChange={(e) => {
                  const next = e.target.value as BranchKey;
                  setBranch(next);
                  setSemester(getAvailableSemesters(next)[0]);
                }}
                className="sd-input w-full px-3 py-2 text-sm"
              >
                {(['FIRSTYEAR', 'CSE', 'ECE', 'MDS'] as BranchKey[]).map((b) => (
                  <option key={b} value={b}>
                    {getBranchLabel(b)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mat-semester" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                Semester
              </label>
              <select
                id="mat-semester"
                value={availableSemesters.includes(semester) ? semester : availableSemesters[0]}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="sd-input w-full px-3 py-2 text-sm"
              >
                {availableSemesters.map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="mat-subject" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
              Subject
            </label>
            <select
              id="mat-subject"
              value={effectiveSubjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="sd-input w-full px-3 py-2 text-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name} ({s.credit} Cr)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="mat-type" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                Resource Type
              </label>
              <select
                id="mat-type"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="sd-input w-full px-3 py-2 text-sm"
              >
                {RESOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mat-unit" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                Unit
              </label>
              <select
                id="mat-unit"
                value={unit}
                onChange={(e) => setUnit(Number(e.target.value))}
                className="sd-input w-full px-3 py-2 text-sm"
              >
                <option value={0}>All Units / Full Syllabus</option>
                <option value={1}>Unit 1</option>
                <option value={2}>Unit 2</option>
                <option value={3}>Unit 3</option>
                <option value={4}>Unit 4</option>
                <option value={5}>Unit 5</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="mat-desc" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
              Short Description
            </label>
            <textarea
              id="mat-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize what topics or exam years this resource covers..."
              className="sd-input w-full px-3.5 py-2 text-sm"
            />
          </div>

          {resourceType === 'Video Lecture' ? (
            <div>
              <label htmlFor="mat-url" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                Video Lecture Link (https://)
              </label>
              <input
                id="mat-url"
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="sd-input w-full px-3.5 py-2 text-sm"
              />
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="mat-file" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                  Attach File (PDF, TXT, MD, PNG, JPG — max 10 MB)
                </label>
                <label
                  htmlFor="mat-file"
                  className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-[12px] border border-dashed border-[var(--sd-border-strong)] bg-[var(--sd-surface-subtle)] text-sm text-[var(--sd-text-secondary)] hover:border-indigo-500 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-[var(--sd-accent)] shrink-0" />
                  <span className="truncate">{file ? file.name : 'Choose a file to upload'}</span>
                </label>
                <input
                  id="mat-file"
                  type="file"
                  accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp"
                  className="sr-only"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <div>
                <label htmlFor="mat-text" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                  Optional Study Notes Text (Markdown preview)
                </label>
                <textarea
                  id="mat-text"
                  rows={3}
                  value={contentText}
                  onChange={(e) => setContentText(e.target.value)}
                  placeholder="Paste key formulas, derivations, or summary points for instant in-app preview..."
                  className="sd-input w-full px-3.5 py-2 text-sm font-mono"
                />
              </div>
            </>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="sd-btn-secondary px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="sd-btn-primary px-5 py-2 text-sm font-medium disabled:opacity-60"
            >
              {submitting ? 'Uploading...' : 'Publish Resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
