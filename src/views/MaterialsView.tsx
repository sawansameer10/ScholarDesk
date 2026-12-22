import { useEffect, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Plus,
  Search,
} from 'lucide-react';
import { api } from '../services/api';
import type { BranchKey, ResourceType, StudyMaterial } from '../types/portal';
import { getBranchShortLabel } from '../utils/sgpa';

interface MaterialsViewProps {
  initialResourceType?: 'All' | ResourceType;
  pageTitle?: string;
  pageSubtitle?: string;
  refreshSignal: number;
  onSelectMaterial: (material: StudyMaterial) => void;
  onOpenUpload: () => void;
  onBookmarkToggled: () => void;
}

const RESOURCE_FILTERS: Array<'All' | ResourceType> = [
  'All',
  'Notes',
  'PDF',
  'Important Questions',
  'PYQ',
  'Syllabus',
  'Reference Book',
  'Video Lecture',
];

export function MaterialsView({
  initialResourceType = 'All',
  pageTitle = 'Study Materials',
  pageSubtitle = 'Subject-wise notes, PDFs, previous year papers, syllabi, reference guides, and video lectures.',
  refreshSignal,
  onSelectMaterial,
  onOpenUpload,
  onBookmarkToggled,
}: MaterialsViewProps) {
  const [resourceType, setResourceType] = useState<'All' | ResourceType>(initialResourceType);
  const [branch, setBranch] = useState<'ALL' | BranchKey>('ALL');
  const [semester, setSemester] = useState<number>(0);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<StudyMaterial[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setPage(1);
  }, [resourceType, branch, semester, bookmarkedOnly, search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getMaterials({
        branch: branch === 'ALL' ? undefined : branch,
        semester: semester === 0 ? undefined : semester,
        resourceType: resourceType === 'All' ? undefined : resourceType,
        search: search.trim() || undefined,
        bookmarkedOnly,
        page,
        limit: 10,
      })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to fetch study materials.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [branch, semester, resourceType, search, bookmarkedOnly, page, refreshSignal]);

  const handleToggleBookmark = async (mat: StudyMaterial) => {
    try {
      const res = await api.toggleBookmark(mat.id);
      setItems((prev) => {
        const updated = prev.map((m) =>
          m.id === mat.id ? { ...m, isBookmarked: res.isBookmarked } : m
        );
        return bookmarkedOnly && !res.isBookmarked
          ? updated.filter((m) => m.id !== mat.id)
          : updated;
      });
      onBookmarkToggled();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update bookmark.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[var(--sd-text)]">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm text-[var(--sd-text-muted)]">
            {pageSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenUpload}
          className="sd-btn-primary inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Upload Material
        </button>
      </div>

      {/* Segmented Resource Type Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {RESOURCE_FILTERS.map((rf) => (
          <button
            key={rf}
            type="button"
            onClick={() => setResourceType(rf)}
            className={`px-3.5 py-1.5 rounded-[9px] text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
              resourceType === rf
                ? 'bg-[var(--sd-accent)] text-white shadow-xs'
                : 'bg-[var(--sd-surface)] border border-[var(--sd-border)] text-[var(--sd-text-secondary)] hover:bg-[var(--sd-surface-hover)] hover:text-[var(--sd-text)]'
            }`}
          >
            {rf}
          </button>
        ))}
      </div>

      {/* Filter & Search Row */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--sd-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes, PYQ papers, subject codes..."
            aria-label="Search study materials"
            className="sd-input w-full pl-9 pr-3 py-2 text-sm"
          />
        </div>

        <select
          aria-label="Filter by branch"
          value={branch}
          onChange={(e) => setBranch(e.target.value as 'ALL' | BranchKey)}
          className="sd-input px-3 py-2 text-sm"
        >
          <option value="ALL">All Branches</option>
          <option value="FIRSTYEAR">First Year (ALL)</option>
          <option value="CSE">CSE</option>
          <option value="ECE">ECE</option>
          <option value="MDS">MDS</option>
        </select>

        <select
          aria-label="Filter by semester"
          value={semester}
          onChange={(e) => setSemester(Number(e.target.value))}
          className="sd-input px-3 py-2 text-sm"
        >
          <option value={0}>All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>
              Semester {s}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setBookmarkedOnly((v) => !v)}
          className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-[10px] text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
            bookmarkedOnly
              ? 'bg-[var(--sd-accent-soft)] border-indigo-300 dark:border-indigo-700 text-[var(--sd-accent-text)]'
              : 'bg-[var(--sd-surface)] border-[var(--sd-border)] text-[var(--sd-text-secondary)] hover:bg-[var(--sd-surface-hover)]'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${bookmarkedOnly ? 'fill-current' : ''}`} />
          Saved
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-[10px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Refined Data Table Card */}
      <div className="sd-card-lg overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 rounded-[10px] bg-[var(--sd-surface-subtle)] animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-14 text-center">
            <p className="text-sm text-[var(--sd-text-muted)]">
              {bookmarkedOnly
                ? 'No bookmarked materials yet. Click the bookmark icon on any resource to save it here.'
                : 'No study materials match your current filters.'}
            </p>
            {!bookmarkedOnly && (
              <button
                type="button"
                onClick={onOpenUpload}
                className="sd-btn-primary mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium"
              >
                Upload the first resource
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--sd-border)] bg-[var(--sd-surface-subtle)] text-[11px] font-medium text-[var(--sd-text-muted)]">
                  <th className="py-3 pl-5 pr-4">Resource</th>
                  <th className="py-3 px-4 hidden md:table-cell">Subject</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Type</th>
                  <th className="py-3 px-4 text-right hidden lg:table-cell">Downloads</th>
                  <th className="py-3 pl-4 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--sd-border)]">
                {items.map((mat) => (
                  <tr
                    key={mat.id}
                    className="hover:bg-[var(--sd-surface-hover)] transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-4 max-w-md">
                      <button
                        type="button"
                        onClick={() => onSelectMaterial(mat)}
                        className="text-left group"
                      >
                        <p className="text-[13.5px] font-medium text-[var(--sd-text)] group-hover:text-[var(--sd-accent-text)] transition-colors">
                          {mat.title}
                        </p>
                        <p className="text-xs text-[var(--sd-text-muted)] mt-0.5 line-clamp-1">
                          {getBranchShortLabel(mat.branch)} · Sem {mat.semester} ·{' '}
                          {mat.unit === 0 ? 'All units' : `Unit ${mat.unit}`} · {mat.uploadedByName}
                        </p>
                      </button>
                    </td>
                    <td className="py-3.5 px-4 hidden md:table-cell">
                      <p className="text-[13px] text-[var(--sd-text-secondary)] truncate max-w-[200px]">
                        {mat.subjectName}
                      </p>
                      <p className="text-[11px] font-mono text-[var(--sd-text-muted)]">
                        {mat.subjectCode}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 hidden sm:table-cell text-xs font-medium text-[var(--sd-text-secondary)] whitespace-nowrap">
                      {mat.resourceType}
                    </td>
                    <td className="py-3.5 px-4 text-right hidden lg:table-cell text-xs font-mono tabular-nums text-[var(--sd-text-muted)]">
                      {mat.downloads}
                    </td>
                    <td className="py-3.5 pl-4 pr-5">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(mat)}
                          aria-label={
                            mat.isBookmarked
                              ? `Remove bookmark for ${mat.title}`
                              : `Bookmark ${mat.title}`
                          }
                          className="p-2 rounded-[8px] text-[var(--sd-text-muted)] hover:text-[var(--sd-accent)] hover:bg-[var(--sd-accent-soft)] transition-colors"
                        >
                          <Bookmark
                            className={`w-4 h-4 ${mat.isBookmarked ? 'fill-current text-[var(--sd-accent)]' : ''}`}
                          />
                        </button>
                        {mat.externalUrl && !mat.externalUrl.startsWith('/assets/') ? (
                          <a
                            href={mat.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open link for ${mat.title}`}
                            className="p-2 rounded-[8px] text-[var(--sd-text-muted)] hover:text-[var(--sd-accent)] hover:bg-[var(--sd-accent-soft)] transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        ) : (
                          <a
                            href={`/api/materials/${encodeURIComponent(mat.id)}/download`}
                            aria-label={`Download PDF for ${mat.title}`}
                            title="Download as PDF"
                            className="p-2 rounded-[8px] text-[var(--sd-text-muted)] hover:text-[var(--sd-accent)] hover:bg-[var(--sd-accent-soft)] transition-colors"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-[var(--sd-text-muted)]">
        <span className="font-mono tabular-nums">
          Showing {items.length} of {total} resources
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="sd-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous
          </button>
          <span className="font-mono tabular-nums px-2">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="sd-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 disabled:opacity-40"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
