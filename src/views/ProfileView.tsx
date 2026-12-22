import { useState, type FormEvent } from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { BranchKey } from '../types/portal';
import { getAvailableSemesters, getBranchForSemester, getBranchLabel } from '../utils/sgpa';

interface ProfileViewProps {
  onUpdated: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ProfileView({ onUpdated }: ProfileViewProps) {
  const { user, updateProfile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState(user?.name ?? '');
  const [branch, setBranch] = useState<BranchKey>(user?.branch ?? 'CSE');
  const [semester, setSemester] = useState<number>(user?.semester ?? 4);
  const [targetSgpa, setTargetSgpa] = useState<number>(user?.targetSgpa ?? 8.5);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  if (!user) return null;

  const availableSemesters = getAvailableSemesters(branch);
  const activeSemester = availableSemesters.includes(semester) ? semester : availableSemesters[0];

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        branch: getBranchForSemester(branch, activeSemester),
        semester: activeSemester,
        targetSgpa,
      });
      setFeedback('Profile preferences saved.');
      onUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[var(--sd-text)]">
          Profile &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-[var(--sd-text-muted)]">
          Update your academic branch, current semester, SGPA goal, and display theme.
        </p>
      </div>

      <section className="sd-card-lg p-6 flex items-center gap-4">
        <div
          aria-hidden="true"
          className="w-16 h-16 rounded-full bg-[var(--sd-accent-soft)] text-[var(--sd-accent-text)] border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center text-lg font-semibold shrink-0"
        >
          {getInitials(user.name)}
        </div>
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold text-[var(--sd-text)] truncate">
            {user.name}
          </h2>
          <p className="text-sm text-[var(--sd-text-muted)] truncate">{user.email}</p>
          <p className="text-xs font-mono text-[var(--sd-accent-text)] mt-1">
            {getBranchLabel(user.branch)} · Semester {user.semester}
          </p>
        </div>
      </section>

      <form onSubmit={handleSave} className="sd-card-lg p-6 space-y-4">
        {feedback && (
          <div className="p-3 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-sm">
            {feedback}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-[10px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="prof-name" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
            Full Name
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sd-input w-full px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-branch" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
              Branch
            </label>
            <select
              id="prof-branch"
              value={branch}
              onChange={(e) => {
                const next = e.target.value as BranchKey;
                setBranch(next);
                setSemester(getAvailableSemesters(next)[0]);
              }}
              className="sd-input w-full px-3 py-2.5 text-sm"
            >
              {(['FIRSTYEAR', 'CSE', 'ECE', 'MDS'] as BranchKey[]).map((b) => (
                <option key={b} value={b}>
                  {getBranchLabel(b)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prof-sem" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
              Current Semester
            </label>
            <select
              id="prof-sem"
              value={activeSemester}
              onChange={(e) => setSemester(Number(e.target.value))}
              className="sd-input w-full px-3 py-2.5 text-sm"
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
          <label htmlFor="prof-target" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
            Target SGPA (0 – 10)
          </label>
          <input
            id="prof-target"
            type="number"
            min="4"
            max="10"
            step="0.05"
            value={targetSgpa}
            onChange={(e) => setTargetSgpa(Number(e.target.value))}
            className="sd-input w-36 px-3.5 py-2.5 text-sm font-mono tabular-nums"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="sd-btn-primary px-5 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      <section className="sd-card-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--sd-text)]">Appearance</h3>
          <p className="text-xs text-[var(--sd-text-muted)] mt-0.5">
            Switch between crisp light and obsidian dark themes.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="sd-btn-secondary inline-flex items-center gap-2 px-4 py-2 text-sm font-medium"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        </button>
      </section>

      <section className="sd-card-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--sd-text)]">Session</h3>
          <p className="text-xs text-[var(--sd-text-muted)] mt-0.5">
            Sign out securely from your ScholarDesk student account.
          </p>
        </div>
        <button
          type="button"
          onClick={() => logout()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </section>
    </div>
  );
}
