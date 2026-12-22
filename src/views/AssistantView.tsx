import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  FileText,
  GraduationCap,
  Paperclip,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { ALL_MANIT_SUBJECTS } from '../data/curriculum';
import { api } from '../services/api';
import type { AssistantMode, BranchKey, ChatMessage } from '../types/portal';
import { getBranchForSemester } from '../utils/sgpa';

interface AssistantViewProps {
  userBranch: BranchKey;
  userSemester: number;
  prefillPrompt?: { question: string; subjectContext?: string; mode?: AssistantMode } | null;
  onPrefillConsumed: () => void;
}

const MODES: Array<{ id: AssistantMode; label: string; hint: string }> = [
  { id: 'general', label: 'Ask Doubt', hint: 'Ask any engineering, math, or science question' },
  { id: 'explain', label: 'Explain Simply', hint: 'Intuitive explanation with a worked example' },
  { id: 'summarize', label: 'Summarize Notes', hint: 'Attach a PDF/note or paste text for key takeaways' },
  { id: 'solve_pyq', label: 'Solve PYQ', hint: 'Step-by-step previous-year exam solution' },
  { id: 'important_questions', label: 'Important Questions', hint: 'High-yield 2, 5 & 10 mark exam questions' },
];

const STARTER_PROMPTS: Array<{ label: string; prompt: string; mode: AssistantMode }> = [
  {
    label: 'Explain Pumping Lemma simply',
    prompt: 'Explain the Pumping Lemma for regular languages in simple language with a proof example.',
    mode: 'explain',
  },
  {
    label: 'Solve a 0/1 Knapsack PYQ',
    prompt: 'Solve a 0/1 Knapsack problem with n=4 items, weights [2, 3, 4, 5], values [3, 4, 5, 6], capacity W=5 using dynamic programming table step by step.',
    mode: 'solve_pyq',
  },
  {
    label: 'DBMS Normalization questions',
    prompt: 'Generate important semester exam questions on Functional Dependencies and BCNF normalization.',
    mode: 'important_questions',
  },
  {
    label: 'Compare Radix-2 DIT & DIF FFT',
    prompt: 'Summarize the differences between Radix-2 DIT-FFT and DIF-FFT algorithms for exam revision.',
    mode: 'summarize',
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AssistantView({
  userBranch,
  userSemester,
  prefillPrompt,
  onPrefillConsumed,
}: AssistantViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<AssistantMode>('general');
  const [subjectContext, setSubjectContext] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const effectiveBranch = getBranchForSemester(userBranch, userSemester);
  const currentSubjects = ALL_MANIT_SUBJECTS.filter(
    (s) => s.branch === effectiveBranch && s.semester === userSemester
  );

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    api
      .getChatHistory()
      .then((res) => {
        if (active) setMessages(res.items);
      })
      .catch(() => {
        if (active) setMessages([]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (prefillPrompt) {
      setQuestion(prefillPrompt.question);
      if (prefillPrompt.subjectContext) setSubjectContext(prefillPrompt.subjectContext);
      if (prefillPrompt.mode) setMode(prefillPrompt.mode);
      onPrefillConsumed();
    }
  }, [prefillPrompt, onPrefillConsumed]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  const handleFilePick = (file: File | null) => {
    if (!file) return;
    setError('');
    setAttachment(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleFilePick(dropped);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!question.trim() && !attachment) {
      setError('Type an academic question or attach a study document first.');
      return;
    }
    setError('');
    setSending(true);
    try {
      const res = await api.askAssistant({
        question: question.trim(),
        mode,
        subjectContext: subjectContext || undefined,
        attachment,
      });
      setMessages((prev) => [...prev, res.message]);
      setQuestion('');
      setAttachment(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI assistant right now.');
    } finally {
      setSending(false);
    }
  };

  const handleClearHistory = async () => {
    try {
      await api.clearChatHistory();
      setMessages([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear chat history.');
    }
  };

  const activeModeMeta = MODES.find((m) => m.id === mode) ?? MODES[0];

  return (
    <div
      className="flex flex-col h-[calc(100vh-8rem)] min-h-[580px] max-w-4xl mx-auto"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDragging(false);
      }}
      onDrop={handleDrop}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--sd-border)]">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[var(--sd-text)]">
            Ask a Doubt
          </h1>
          <p className="mt-1 text-sm text-[var(--sd-text-muted)]">
            Academic AI study assistant for summaries, explanations, PYQ solutions, and PDF review.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Subject context"
            value={subjectContext}
            onChange={(e) => setSubjectContext(e.target.value)}
            className="sd-input px-3 py-1.5 text-xs font-medium max-w-[210px]"
          >
            <option value="">General Academic</option>
            {currentSubjects.map((s) => (
              <option key={s.id} value={s.name}>
                {s.code} · {s.name}
              </option>
            ))}
          </select>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              aria-label="Clear chat history"
              className="sd-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--sd-text-secondary)] hover:text-red-600 dark:hover:text-red-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Mode Selector Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-3">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`px-3 py-1.5 rounded-[9px] text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
              mode === m.id
                ? 'bg-[var(--sd-accent)] text-white shadow-xs'
                : 'bg-[var(--sd-surface)] border border-[var(--sd-border)] text-[var(--sd-text-secondary)] hover:bg-[var(--sd-surface-hover)] hover:text-[var(--sd-text)]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Chat Conversation Area */}
      <div className="flex-1 overflow-y-auto py-4 space-y-6 pr-1">
        {loadingHistory ? (
          <div className="space-y-4">
            <div className="h-16 w-2/3 ml-auto rounded-[16px] bg-[var(--sd-surface)] border border-[var(--sd-border)] animate-pulse" />
            <div className="h-32 w-4/5 rounded-[16px] bg-[var(--sd-surface)] border border-[var(--sd-border)] animate-pulse" />
          </div>
        ) : messages.length === 0 ? (
          <div className="py-8 text-center space-y-7">
            <div className="max-w-md mx-auto">
              <div className="w-11 h-11 rounded-[14px] bg-[var(--sd-accent-soft)] border border-indigo-200/70 dark:border-indigo-800/50 flex items-center justify-center mx-auto mb-4">
                <GraduationCap className="w-5 h-5 text-[var(--sd-accent)]" />
              </div>
              <h2 className="text-[18px] font-semibold tracking-[-0.015em] text-[var(--sd-text)]">
                What would you like to study today?
              </h2>
              <p className="mt-1.5 text-sm text-[var(--sd-text-muted)] leading-relaxed">
                Ask any semester question or upload notes, PDFs, or question papers. Non-academic questions are politely redirected.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 max-w-2xl mx-auto text-left">
              {STARTER_PROMPTS.map((sp) => (
                <button
                  key={sp.label}
                  type="button"
                  onClick={() => {
                    setMode(sp.mode);
                    setQuestion(sp.prompt);
                  }}
                  className="sd-card sd-card-interactive p-4 text-left"
                >
                  <p className="text-[13.5px] font-semibold text-[var(--sd-text)]">{sp.label}</p>
                  <p className="mt-1 text-xs text-[var(--sd-text-muted)] line-clamp-2 leading-relaxed">
                    {sp.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="space-y-4">
              {/* Student Message Bubble */}
              <div className="flex justify-end">
                <div className="max-w-[85%] sm:max-w-[74%] rounded-[16px] rounded-br-[4px] bg-indigo-600 dark:bg-indigo-600 text-white px-4 py-3 text-sm leading-relaxed shadow-xs">
                  {msg.subjectContext && (
                    <p className="text-[11px] text-indigo-100/90 mb-1 font-medium">
                      {msg.subjectContext} · {MODES.find((m) => m.id === msg.mode)?.label ?? 'Doubt'}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap">{msg.question}</p>
                  {msg.attachment && (
                    <p className="mt-2 pt-2 border-t border-white/20 text-xs text-indigo-100 font-mono truncate">
                      Attached: {msg.attachment.name}
                    </p>
                  )}
                </div>
              </div>

              {/* Assistant Message Bubble */}
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-[10px] bg-[var(--sd-accent-soft)] border border-indigo-200/70 dark:border-indigo-800/50 flex items-center justify-center shrink-0 mt-0.5">
                  <GraduationCap className="w-4 h-4 text-[var(--sd-accent)]" />
                </div>
                <div className="sd-card-lg rounded-tl-[4px] max-w-[90%] sm:max-w-[84%] px-5 py-4">
                  <div className="flex items-center justify-between gap-4 mb-2 text-xs text-[var(--sd-text-muted)]">
                    <span className="font-semibold text-[var(--sd-text)]">ScholarDesk AI</span>
                    <span className="font-mono tabular-nums">
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="academic-md text-[14px] overflow-x-auto">
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {msg.response}
                    </ReactMarkdown>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}

        {/* Animated Typing Indicator */}
        {sending && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-[10px] bg-[var(--sd-accent-soft)] border border-indigo-200/70 dark:border-indigo-800/50 flex items-center justify-center shrink-0 mt-0.5">
              <GraduationCap className="w-4 h-4 text-[var(--sd-accent)]" />
            </div>
            <div className="sd-card rounded-tl-[4px] px-4 py-3.5 inline-flex items-center gap-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="sd-typing-dot" />
                <span className="sd-typing-dot" />
                <span className="sd-typing-dot" />
              </div>
              <span className="text-xs text-[var(--sd-text-muted)]">Drafting academic answer...</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer + Drag-and-Drop File Area */}
      <form onSubmit={handleSubmit} className="pt-3 border-t border-[var(--sd-border)] space-y-2.5">
        {error && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-[10px] bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {/* Quick Suggested Follow-up Chips */}
        {messages.length > 0 && !attachment && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {STARTER_PROMPTS.slice(0, 3).map((sp) => (
              <button
                key={sp.label}
                type="button"
                onClick={() => {
                  setMode(sp.mode);
                  setQuestion(sp.prompt);
                }}
                className="px-2.5 py-1 rounded-[8px] border border-[var(--sd-border)] bg-[var(--sd-surface)] text-[11px] font-medium text-[var(--sd-text-secondary)] hover:border-indigo-400/50 hover:text-[var(--sd-accent-text)] transition-colors whitespace-nowrap shrink-0"
              >
                {sp.label}
              </button>
            ))}
          </div>
        )}

        {/* File Dropzone / Active Attachment Preview */}
        {attachment ? (
          <div className="sd-card px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-[8px] bg-[var(--sd-accent-soft)] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-[var(--sd-accent)]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--sd-text)] truncate">{attachment.name}</p>
                <p className="text-[11px] font-mono text-[var(--sd-text-muted)]">
                  {formatFileSize(attachment.size)} · Ready to analyze
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAttachment(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              aria-label="Remove attachment"
              className="p-1.5 rounded-[8px] text-[var(--sd-text-muted)] hover:text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label
            htmlFor="ai-attachment"
            className={`flex items-center justify-between gap-3 px-3.5 py-2 rounded-[12px] border border-dashed text-xs cursor-pointer transition-colors ${
              isDragging
                ? 'border-indigo-500 bg-[var(--sd-accent-soft)] text-[var(--sd-accent-text)]'
                : 'border-[var(--sd-border-strong)] bg-[var(--sd-surface-subtle)]/70 text-[var(--sd-text-muted)] hover:border-indigo-400 hover:text-[var(--sd-text-secondary)]'
            }`}
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Upload className="w-3.5 h-3.5 shrink-0 text-[var(--sd-accent)]" />
              <span>Drop a PDF, lecture note, or question paper here, or click to upload</span>
            </span>
            <span className="font-mono text-[10px] shrink-0 hidden sm:inline">Max 8 MB</span>
          </label>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.webp"
          className="sr-only"
          id="ai-attachment"
          onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
        />

        <div className="sd-card-lg flex items-end gap-2 p-2 focus-within:border-[var(--sd-accent)] focus-within:shadow-[0_0_0_3px_var(--sd-accent-soft)]">
          <label
            htmlFor="ai-attachment"
            title="Attach PDF, image, or text note"
            className="p-2.5 rounded-[9px] text-[var(--sd-text-muted)] hover:text-[var(--sd-text)] hover:bg-[var(--sd-surface-subtle)] cursor-pointer shrink-0 transition-colors"
          >
            <Paperclip className="w-4 h-4" />
            <span className="sr-only">Attach study document</span>
          </label>

          <textarea
            rows={1}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e as unknown as FormEvent);
              }
            }}
            placeholder={`${activeModeMeta.hint}...`}
            aria-label="Ask an academic question"
            className="flex-1 resize-none bg-transparent py-2 px-1 text-sm text-[var(--sd-text)] placeholder:text-[var(--sd-text-muted)] focus:outline-none max-h-36"
          />

          <button
            type="submit"
            disabled={sending}
            aria-label="Send question"
            className="sd-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium disabled:opacity-60 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
