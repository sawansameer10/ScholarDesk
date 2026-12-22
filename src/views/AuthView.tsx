import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  FileText,
  GraduationCap,
  MessageSquare,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { BranchKey } from '../types/portal';
import { getAvailableSemesters, getBranchForSemester, getBranchLabel } from '../utils/sgpa';

const HIGHLIGHTS = [
  {
    icon: BookOpen,
    title: 'Structured MANIT Curriculum',
    desc: 'First Year, CSE, ECE, and MDS subjects organized unit by unit across all 8 semesters.',
  },
  {
    icon: FileText,
    title: 'Notes & Previous Year Papers',
    desc: 'Filter, preview, bookmark, and download unit summaries, syllabi, and solved PYQs.',
  },
  {
    icon: MessageSquare,
    title: 'Gemini AI Study Assistant',
    desc: 'Ask academic doubts, upload PDFs or lecture notes, and get step-by-step explanations.',
  },
  {
    icon: Calculator,
    title: 'Live SGPA & CGPA Planner',
    desc: 'Calculate exact credit-weighted grades and project what you need next semester.',
  },
];

export function AuthView() {
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [branch, setBranch] = useState<BranchKey>('CSE');
  const [semester, setSemester] = useState<number>(4);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        const resolvedBranch = getBranchForSemester(branch, semester);
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          branch: resolvedBranch,
          semester,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUseDemo = async () => {
    setError('');
    setMode('login');
    setEmail('student@manit.ac.in');
    setPassword('Scholar123!');
    setSubmitting(true);
    try {
      await login('student@manit.ac.in', 'Scholar123!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in with demo account.');
    } finally {
      setSubmitting(false);
    }
  };

  const semesterOptions = branch === 'FIRSTYEAR' ? [1, 2] : getAvailableSemesters(branch);

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[var(--sd-bg)] text-[var(--sd-text)]">
      {/* Left EdTech SaaS Brand & Product Preview Column */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden flex-col justify-between p-12 bg-[#11131C] text-white">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0F1020] via-[#171832] to-[#1E1538]" />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-indigo-600 flex items-center justify-center shadow-sm">
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-[16px] tracking-tight text-white">ScholarDesk</span>
        </div>

        <div className="relative z-10 max-w-lg my-auto py-8">
          <p className="text-xs font-medium text-indigo-300 tracking-wide">
            Academic Study Portal
          </p>
          <h1 className="mt-3 text-[36px] font-semibold tracking-[-0.03em] leading-[1.16] text-balance text-white">
            A focused workspace for college exam preparation.
          </h1>
          <p className="mt-4 text-[15px] text-slate-300 leading-relaxed">
            Bring your syllabus, notes, previous year papers, AI tutor, and SGPA calculations together in one fast, calm interface.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-3.5 rounded-[14px] bg-white/[0.05] border border-white/[0.09] backdrop-blur-xs"
                >
                  <div className="w-8 h-8 rounded-[9px] bg-indigo-500/20 border border-indigo-400/25 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-indigo-300" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white leading-snug">{item.title}</p>
                    <p className="text-xs text-slate-300/85 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Built around the MANIT B.Tech curriculum · First Year, CSE, ECE &amp; MDS
        </p>
      </div>

      {/* Right Authentication Form Column */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 lg:invisible">
            <div className="w-8 h-8 rounded-[10px] bg-indigo-600 flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-base tracking-tight">ScholarDesk</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="sd-btn-secondary p-2 text-[var(--sd-text-secondary)]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full max-w-[420px] mx-auto my-auto py-8">
          <div className="mb-7">
            <h2 className="text-[26px] font-semibold tracking-[-0.025em] text-[var(--sd-text)]">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--sd-text-muted)]">
              {mode === 'login'
                ? 'Sign in to access your courses, bookmarks, AI chats, and SGPA tracker.'
                : 'Personalize ScholarDesk with your branch and current semester.'}
            </p>
          </div>

          <div className="sd-card-lg p-6 sm:p-7">
            {/* Segmented Mode Control */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-[var(--sd-surface-subtle)] border border-[var(--sd-border)] mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 text-xs font-medium rounded-[8px] transition-all duration-150 ${
                  mode === 'login'
                    ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs border border-[var(--sd-border)]'
                    : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text)] border border-transparent'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2 text-xs font-medium rounded-[8px] transition-all duration-150 ${
                  mode === 'register'
                    ? 'bg-[var(--sd-surface)] text-[var(--sd-text)] shadow-xs border border-[var(--sd-border)]'
                    : 'text-[var(--sd-text-muted)] hover:text-[var(--sd-text)] border border-transparent'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-[10px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Priya Verma"
                    className="sd-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                  University or Personal Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@manit.ac.in"
                  className="sd-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                  className="sd-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-branch" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                      Branch
                    </label>
                    <select
                      id="auth-branch"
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
                    <label htmlFor="auth-semester" className="block text-xs font-medium text-[var(--sd-text-secondary)] mb-1.5">
                      Semester
                    </label>
                    <select
                      id="auth-semester"
                      value={semesterOptions.includes(semester) ? semester : semesterOptions[0]}
                      onChange={(e) => setSemester(Number(e.target.value))}
                      className="sd-input w-full px-3 py-2.5 text-sm"
                    >
                      {semesterOptions.map((sem) => (
                        <option key={sem} value={sem}>
                          Semester {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="sd-btn-primary w-full py-2.5 px-4 text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? mode === 'login'
                      ? 'Signing in...'
                      : 'Creating account...'
                    : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
                </span>
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <div className="mt-5 pt-5 border-t border-[var(--sd-border)]">
              <p className="text-xs text-[var(--sd-text-muted)] mb-2.5">
                Exploring the portal? Jump straight into the seeded CSE Semester 6 workspace.
              </p>
              <button
                type="button"
                disabled={submitting}
                onClick={handleUseDemo}
                className="sd-btn-secondary w-full py-2.5 px-4 text-sm font-medium text-[var(--sd-text)] disabled:opacity-60"
              >
                Continue with Demo Student (Sameer Sawan)
              </button>
            </div>
          </div>
        </div>

        <p className="text-xs text-[var(--sd-text-muted)] text-center">
          Curriculum data &amp; 10-point grading scale aligned with MANIT B.Tech semesters.
        </p>
      </div>
    </div>
  );
}
