import { useEffect, useState } from 'react';
import {
  Bookmark,
  Download,
  ExternalLink,
  MessageSquare,
  Trash2,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { api } from '../services/api';
import type { StudyMaterial } from '../types/portal';
import { getBranchShortLabel } from '../utils/sgpa';

interface MaterialPreviewDrawerProps {
  material: StudyMaterial | null;
  currentUserId?: string;
  onClose: () => void;
  onBookmarkChange: (id: string, isBookmarked: boolean) => void;
  onAskAiAbout: (material: StudyMaterial) => void;
  onDeleted: (id: string) => void;
}

export function MaterialPreviewDrawer({
  material,
  currentUserId,
  onClose,
  onBookmarkChange,
  onAskAiAbout,
  onDeleted,
}: MaterialPreviewDrawerProps) {
  const [contentText, setContentText] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [busyBookmark, setBusyBookmark] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!material) return;
    let active = true;
    setLoading(true);
    setError('');
    setContentText(undefined);
    api
      .getMaterialDetail(material.id)
      .then((res) => {
        if (active) setContentText(res.material.contentText);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load preview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [material]);

  if (!material) return null;

  const canDelete = Boolean(currentUserId && material.uploadedById === currentUserId);

  const handleToggleBookmark = async () => {
    setBusyBookmark(true);
    try {
      const res = await api.toggleBookmark(material.id);
      onBookmarkChange(material.id, res.isBookmarked);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update bookmark.');
    } finally {
      setBusyBookmark(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.deleteMaterial(material.id);
      onDeleted(material.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete material.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Study material preview"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl h-full bg-[var(--sd-surface)] border-l border-[var(--sd-border)] flex flex-col"
        style={{ boxShadow: 'var(--sd-shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[var(--sd-border)]">
          <div className="min-w-0">
            <p className="text-[11px] text-[var(--sd-accent-text)] font-mono tabular-nums">
              {material.subjectCode} · {getBranchShortLabel(material.branch)} · Sem {material.semester} ·{' '}
              {material.unit === 0 ? 'All Units' : `Unit ${material.unit}`}
            </p>
            <h2 className="mt-1.5 text-[18px] font-semibold tracking-[-0.015em] text-[var(--sd-text)] leading-snug">
              {material.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close material preview"
            className="p-2 rounded-[9px] text-[var(--sd-text-muted)] hover:text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <p className="text-sm text-[var(--sd-text-secondary)] leading-relaxed">
            {material.description}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[var(--sd-border)] text-xs">
            <div>
              <p className="text-[var(--sd-text-muted)]">Type</p>
              <p className="mt-1 font-medium text-[var(--sd-text)]">{material.resourceType}</p>
            </div>
            <div>
              <p className="text-[var(--sd-text-muted)]">Subject</p>
              <p className="mt-1 font-medium text-[var(--sd-text)] truncate">{material.subjectName}</p>
            </div>
            <div>
              <p className="text-[var(--sd-text-muted)]">Uploaded by</p>
              <p className="mt-1 font-medium text-[var(--sd-text)] truncate">{material.uploadedByName}</p>
            </div>
            <div>
              <p className="text-[var(--sd-text-muted)]">Downloads</p>
              <p className="mt-1 font-medium font-mono tabular-nums text-[var(--sd-text)]">
                {material.downloads}
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-[10px] bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-sm">
              {error}
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-[var(--sd-text)] mb-3">
              Resource Notes &amp; Summary
            </h3>
            {loading ? (
              <div className="space-y-2.5">
                <div className="h-4 w-3/4 rounded bg-[var(--sd-surface-subtle)] animate-pulse" />
                <div className="h-4 w-full rounded bg-[var(--sd-surface-subtle)] animate-pulse" />
                <div className="h-4 w-5/6 rounded bg-[var(--sd-surface-subtle)] animate-pulse" />
              </div>
            ) : contentText ? (
              <div className="academic-md text-sm rounded-[14px] bg-[var(--sd-surface-subtle)] p-5 border border-[var(--sd-border)] overflow-x-auto">
                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                  {contentText}
                </ReactMarkdown>
              </div>
            ) : (
              <p className="text-sm text-[var(--sd-text-muted)] rounded-[14px] bg-[var(--sd-surface-subtle)] p-5 border border-[var(--sd-border)]">
                Use the download button below to save the full attachment, or open the linked lecture resource.
              </p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[var(--sd-border)] flex flex-wrap items-center justify-between gap-3 bg-[var(--sd-surface-subtle)]/50">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyBookmark}
              onClick={handleToggleBookmark}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                material.isBookmarked
                  ? 'bg-[var(--sd-accent-soft)] border-indigo-300 dark:border-indigo-700 text-[var(--sd-accent-text)]'
                  : 'bg-[var(--sd-surface)] border-[var(--sd-border)] text-[var(--sd-text-secondary)] hover:bg-[var(--sd-surface-hover)]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${material.isBookmarked ? 'fill-current' : ''}`} />
              {material.isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>

            <button
              type="button"
              onClick={() => {
                onAskAiAbout(material);
                onClose();
              }}
              className="sd-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[var(--sd-accent)]" />
              Ask AI Tutor
            </button>

            {canDelete && (
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                aria-label="Delete uploaded material"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {material.externalUrl && !material.externalUrl.startsWith('/assets/') && (
              <a
                href={material.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sd-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Link
              </a>
            )}
            <a
              href={`/api/materials/${encodeURIComponent(material.id)}/download`}
              className="sd-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
