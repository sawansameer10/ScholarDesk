/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Calculator,
  FileArchive,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Search,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { MaterialPreviewDrawer } from './components/MaterialPreviewDrawer';
import { UploadMaterialModal } from './components/UploadMaterialModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { api } from './services/api';
import type {
  AssistantMode,
  DashboardSummary,
  ResourceType,
  StudyMaterial,
  Subject,
} from './types/portal';
import { getBranchShortLabel } from './utils/sgpa';
import { AssistantView } from './views/AssistantView';
import { AuthView } from './views/AuthView';
import { DashboardView } from './views/DashboardView';
import { MaterialsView } from './views/MaterialsView';
import { ProfileView } from './views/ProfileView';
import { SgpaCalculatorView } from './views/SgpaCalculatorView';
import { SubjectsView } from './views/SubjectsView';

type TabId = 'dashboard' | 'subjects' | 'materials' | 'pyqs' | 'assistant' | 'sgpa' | 'profile';

interface NavGroup {
  label: string;
  items: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'subjects', label: 'Subjects', icon: BookOpen },
      { id: 'materials', label: 'Study Materials', icon: FileText },
      { id: 'pyqs', label: 'PYQ Papers', icon: FileArchive },
    ],
  },
  {
    label: 'Study Tools',
    items: [
      { id: 'assistant', label: 'Ask a Doubt', icon: MessageSquare },
      { id: 'sgpa', label: 'SGPA Calculator', icon: Calculator },
    ],
  },
  {
    label: 'Account',
    items: [{ id: 'profile', label: 'Profile', icon: UserIcon }],
  },
];

const TAB_TITLES: Record<TabId, string> = {
  dashboard: 'Dashboard',
  subjects: 'Subjects',
  materials: 'Study Materials',
  pyqs: 'PYQ Papers',
  assistant: 'Ask a Doubt',
  sgpa: 'SGPA Calculator',
  profile: 'Profile',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function PortalShell() {
  const { user, loading: authLoading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [materialsFilterPreset, setMaterialsFilterPreset] = useState<'All' | ResourceType>('All');

  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [materialsRefresh, setMaterialsRefresh] = useState(0);

  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [previewMaterial, setPreviewMaterial] = useState<StudyMaterial | null>(null);
  const [aiPrefill, setAiPrefill] = useState<{
    question: string;
    subjectContext?: string;
    mode?: AssistantMode;
  } | null>(null);

  const loadDashboard = useCallback(() => {
    if (!user) return;
    setDashboardLoading(true);
    api
      .getDashboard()
      .then((res) => setDashboard(res))
      .catch(() => setDashboard(null))
      .finally(() => setDashboardLoading(false));
  }, [user]);

  useEffect(() => {
    if (user) {
      loadDashboard();
    } else {
      setDashboard(null);
    }
  }, [user, loadDashboard]);

  // Global Cmd+K / Ctrl+K shortcut for search
  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--sd-bg)] text-[var(--sd-text-muted)] text-sm">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 rounded-[6px] bg-indigo-600/20 flex items-center justify-center">
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse" />
          </div>
          <span>Loading ScholarDesk...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const navigateTo = (tab: TabId) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    if (tab !== 'subjects') setSelectedSubject(null);
    if (tab === 'pyqs') {
      setMaterialsFilterPreset('PYQ');
    } else if (tab === 'materials') {
      setMaterialsFilterPreset('All');
    }
  };

  const handleSelectSubject = (subject: Subject) => {
    setSelectedSubject(subject);
    setActiveTab('subjects');
    setSidebarOpen(false);
  };

  const handleAskAiAbout = (material: StudyMaterial) => {
    setAiPrefill({
      question: `Summarize the key exam concepts from "${material.title}" (${material.subjectName}, Unit ${
        material.unit === 0 ? 'All' : material.unit
      }) and suggest 3 likely exam questions.`,
      subjectContext: material.subjectName,
      mode: 'summarize',
    });
    setActiveTab('assistant');
  };

  const handleAskAiForSubject = (subject: Subject, prompt?: string) => {
    setAiPrefill({
      question:
        prompt ||
        `Explain the most important exam topics from ${subject.name} (${subject.code}).`,
      subjectContext: subject.name,
      mode: prompt?.includes('important') ? 'important_questions' : 'explain',
    });
    setActiveTab('assistant');
  };

  const activeNavLabel = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-[var(--sd-bg)] text-[var(--sd-text)] flex overflow-x-clip">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation (Linear / Notion inspired) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-20 h-screen w-[252px] shrink-0 border-r border-[var(--sd-border)] bg-[var(--sd-surface)] flex flex-col justify-between transition-transform duration-200 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="h-[60px] px-4 flex items-center justify-between border-b border-[var(--sd-border)]">
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-7 h-7 rounded-[8px] bg-indigo-600 flex items-center justify-center shadow-xs group-hover:bg-indigo-700 transition-colors shrink-0">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-[15px] tracking-[-0.02em] text-[var(--sd-text)] whitespace-nowrap">
                ScholarDesk
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-[8px] text-[var(--sd-text-muted)] lg:hidden hover:bg-[var(--sd-surface-subtle)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Search Trigger */}
          <div className="px-3 pt-3 pb-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search portal"
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] border border-[var(--sd-border)] bg-[var(--sd-surface-subtle)] text-xs text-[var(--sd-text-muted)] hover:border-[var(--sd-border-strong)] hover:text-[var(--sd-text-secondary)] transition-colors"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span>Quick search...</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center font-mono text-[10px] px-1.5 py-0.5 rounded-[5px] bg-[var(--sd-surface)] border border-[var(--sd-border)] text-[var(--sd-text-muted)]">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Grouped Navigation */}
          <nav aria-label="Primary navigation" className="px-3 py-3 space-y-5 overflow-y-auto flex-1">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-0.5">
                <p className="px-2.5 pb-1 text-[11px] font-medium text-[var(--sd-text-muted)]">
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[9px] text-[13.5px] font-medium transition-all duration-150 whitespace-nowrap ${
                        isActive
                          ? 'bg-[var(--sd-accent-soft)] text-[var(--sd-accent-text)]'
                          : 'text-[var(--sd-text-secondary)] hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)]'
                      }`}
                    >
                      <Icon
                        className={`w-[16px] h-[16px] shrink-0 transition-colors ${
                          isActive ? 'text-[var(--sd-accent)]' : 'text-[var(--sd-text-muted)]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Account Footer */}
        <div className="p-3 border-t border-[var(--sd-border)] space-y-2">
          <button
            type="button"
            onClick={() => navigateTo('profile')}
            className="w-full flex items-center gap-2.5 p-2 rounded-[10px] hover:bg-[var(--sd-surface-subtle)] transition-colors text-left"
          >
            <div
              aria-hidden="true"
              className="w-8 h-8 rounded-full bg-[var(--sd-accent-soft)] text-[var(--sd-accent-text)] border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center text-xs font-semibold shrink-0"
            >
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-[var(--sd-text)] truncate">{user.name}</p>
              <p className="text-[11px] text-[var(--sd-text-muted)] font-mono truncate">
                {getBranchShortLabel(user.branch)} · Sem {user.semester}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] text-xs font-medium text-[var(--sd-text-muted)] hover:bg-[var(--sd-surface-subtle)] hover:text-[var(--sd-text)] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-10 h-[60px] border-b border-[var(--sd-border)] bg-[var(--sd-surface)]/85 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 rounded-[9px] text-[var(--sd-text-secondary)] lg:hidden hover:bg-[var(--sd-surface-subtle)]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[var(--sd-text-muted)]">Workspace</span>
              <span className="hidden sm:inline text-[var(--sd-border-strong)]">/</span>
              <span className="font-medium text-[var(--sd-text)] truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open global search"
              className="sd-btn-secondary inline-flex items-center gap-2 px-3 py-1.5 text-xs text-[var(--sd-text-muted)] whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search subjects, notes, PYQs...</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="sd-btn-secondary p-2 text-[var(--sd-text-secondary)] shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => navigateTo('profile')}
              aria-label="Open student profile"
              className="w-8 h-8 rounded-full bg-[var(--sd-accent-soft)] text-[var(--sd-accent-text)] border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center text-xs font-semibold shrink-0 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              {getInitials(user.name)}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1240px] w-full mx-auto min-w-0">
          {activeTab === 'dashboard' && (
            <DashboardView
              data={dashboard}
              loading={dashboardLoading}
              onNavigate={(tab) => navigateTo(tab)}
              onSelectSubject={handleSelectSubject}
              onSelectMaterial={(mat) => setPreviewMaterial(mat)}
              onOpenUpload={() => setUploadOpen(true)}
            />
          )}

          {activeTab === 'subjects' && (
            <SubjectsView
              defaultBranch={user.branch}
              defaultSemester={user.semester}
              selectedSubject={selectedSubject}
              onSelectSubject={setSelectedSubject}
              onSelectMaterial={(mat) => setPreviewMaterial(mat)}
              onAskAiForSubject={handleAskAiForSubject}
              onBookmarkToggled={() => {
                loadDashboard();
                setMaterialsRefresh((n) => n + 1);
              }}
            />
          )}

          {(activeTab === 'materials' || activeTab === 'pyqs') && (
            <MaterialsView
              key={activeTab}
              initialResourceType={activeTab === 'pyqs' ? 'PYQ' : materialsFilterPreset}
              pageTitle={activeTab === 'pyqs' ? 'PYQ Papers' : 'Study Materials'}
              pageSubtitle={
                activeTab === 'pyqs'
                  ? 'Previous year MANIT question papers organized by branch, semester, and subject.'
                  : 'Subject-wise notes, PDFs, previous year papers, syllabi, reference guides, and video lectures.'
              }
              refreshSignal={materialsRefresh}
              onSelectMaterial={(mat) => setPreviewMaterial(mat)}
              onOpenUpload={() => setUploadOpen(true)}
              onBookmarkToggled={loadDashboard}
            />
          )}

          {activeTab === 'assistant' && (
            <AssistantView
              userBranch={user.branch}
              userSemester={user.semester}
              prefillPrompt={aiPrefill}
              onPrefillConsumed={() => setAiPrefill(null)}
            />
          )}

          {activeTab === 'sgpa' && (
            <SgpaCalculatorView
              defaultBranch={user.branch}
              defaultSemester={user.semester}
              targetCgpa={user.targetSgpa}
              onGpaSaved={loadDashboard}
            />
          )}

          {activeTab === 'profile' && <ProfileView onUpdated={loadDashboard} />}
        </main>
      </div>

      {/* Modals & Drawers */}
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectSubject={handleSelectSubject}
        onSelectMaterial={(mat) => setPreviewMaterial(mat)}
      />

      <MaterialPreviewDrawer
        material={previewMaterial}
        currentUserId={user.id}
        onClose={() => setPreviewMaterial(null)}
        onBookmarkChange={(id, isBookmarked) => {
          setPreviewMaterial((prev) =>
            prev && prev.id === id ? { ...prev, isBookmarked } : prev
          );
          setMaterialsRefresh((n) => n + 1);
          loadDashboard();
        }}
        onAskAiAbout={handleAskAiAbout}
        onDeleted={() => {
          setMaterialsRefresh((n) => n + 1);
          loadDashboard();
        }}
      />

      <UploadMaterialModal
        open={uploadOpen}
        defaultBranch={user.branch}
        defaultSemester={user.semester}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => {
          setMaterialsRefresh((n) => n + 1);
          loadDashboard();
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PortalShell />
      </AuthProvider>
    </ThemeProvider>
  );
}
