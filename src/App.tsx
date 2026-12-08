import {
  BookOpen,
  Code2,
  FlaskConical,
  Menu,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { DesignDocsView } from './components/DesignDocsView';
import { PromptInspectorView } from './components/PromptInspectorView';
import { TestHarnessView } from './components/TestHarnessView';
import { WorkbenchView } from './components/WorkbenchView';
import { RAG_TEST_CASES } from './rag/testSuite';
import type {
  ConstraintMode,
  ConstrainedRagResult,
  EvaluatedTestCase,
  EvaluationSummary,
  Passage,
  RagTestCase,
} from './rag/types';

type ActiveTab = 'workbench' | 'harness' | 'prompt' | 'docs';

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  breadcrumb: string;
  Icon: typeof SlidersHorizontal;
}> = [
  {
    id: 'workbench',
    label: 'Answer Workbench',
    breadcrumb: 'Answer Workbench',
    Icon: SlidersHorizontal,
  },
  {
    id: 'harness',
    label: 'Test Harness',
    breadcrumb: 'Test Harness',
    Icon: FlaskConical,
  },
  {
    id: 'prompt',
    label: 'Prompt & Interface',
    breadcrumb: 'Prompt & Interface',
    Icon: Code2,
  },
  {
    id: 'docs',
    label: 'Design & Mitigations',
    breadcrumb: 'Design & Mitigations',
    Icon: BookOpen,
  },
];

export default function App() {
  const initialCase = RAG_TEST_CASES[0];

  const [activeTab, setActiveTab] = useState<ActiveTab>('workbench');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Workbench state
  const [activePresetId, setActivePresetId] = useState<string | null>(initialCase.id);
  const [query, setQuery] = useState<string>(initialCase.query);
  const [passages, setPassages] = useState<Passage[]>(
    initialCase.passages.map((p) => ({ ...p }))
  );
  const [mode, setMode] = useState<ConstraintMode>('allow_partial');
  const [result, setResult] = useState<ConstrainedRagResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Test Harness state
  const [evaluationsById, setEvaluationsById] = useState<
    Record<string, EvaluatedTestCase>
  >({});
  const [runningIds, setRunningIds] = useState<Set<string>>(new Set());
  const [runningAll, setRunningAll] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const handleSelectPreset = (presetId: string) => {
    const found = RAG_TEST_CASES.find((tc) => tc.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setQuery(found.query);
    setPassages(found.passages.map((p) => ({ ...p })));
    setResult(null);
    setError(null);
  };

  const handleLoadInWorkbench = (tc: RagTestCase) => {
    setActivePresetId(tc.id);
    setQuery(tc.query);
    setPassages(tc.passages.map((p) => ({ ...p })));
    const existingEval = evaluationsById[tc.id];
    setResult(existingEval ? existingEval.result : null);
    setError(null);
    setActiveTab('workbench');
  };

  const handleGenerate = async () => {
    if (!query.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/rag/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, passages, mode }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Request failed.');
      }
      setResult(data as ConstrainedRagResult);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate grounded answer.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRunSingle = async (testCaseId: string) => {
    if (runningIds.has(testCaseId) || runningAll) return;
    setEvalError(null);
    setRunningIds((prev) => {
      const next = new Set(prev);
      next.add(testCaseId);
      return next;
    });
    try {
      const response = await fetch('/api/rag/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testCaseIds: [testCaseId], mode }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Evaluation request failed.');
      }
      const summary = data as EvaluationSummary;
      if (summary.evaluations[0]) {
        setEvaluationsById((prev) => ({
          ...prev,
          [testCaseId]: summary.evaluations[0],
        }));
      }
    } catch (err: unknown) {
      setEvalError(
        err instanceof Error ? err.message : 'Failed to evaluate test case.'
      );
    } finally {
      setRunningIds((prev) => {
        const next = new Set(prev);
        next.delete(testCaseId);
        return next;
      });
    }
  };

  const handleRunAll = async () => {
    if (runningAll) return;
    setRunningAll(true);
    setEvalError(null);

    // Run sequentially so the user sees live row-by-row updates across all 7 cases
    for (const tc of RAG_TEST_CASES) {
      setRunningIds((prev) => {
        const next = new Set(prev);
        next.add(tc.id);
        return next;
      });
      try {
        const response = await fetch('/api/rag/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ testCaseIds: [tc.id], mode }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || `Evaluation failed on ${tc.id}.`);
        }
        const summary = data as EvaluationSummary;
        if (summary.evaluations[0]) {
          setEvaluationsById((prev) => ({
            ...prev,
            [tc.id]: summary.evaluations[0],
          }));
        }
      } catch (err: unknown) {
        setEvalError(
          err instanceof Error
            ? err.message
            : `Evaluation stopped on ${tc.id}.`
        );
        setRunningIds((prev) => {
          const next = new Set(prev);
          next.delete(tc.id);
          return next;
        });
        break;
      } finally {
        setRunningIds((prev) => {
          const next = new Set(prev);
          next.delete(tc.id);
          return next;
        });
      }
    }

    setRunningAll(false);
  };

  const activeNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const handlePrimaryHeaderAction = () => {
    if (activeTab === 'workbench') {
      void handleGenerate();
    } else if (activeTab === 'harness') {
      void handleRunAll();
    } else if (activeTab === 'prompt') {
      setActiveTab('workbench');
    } else {
      setActiveTab('harness');
    }
  };

  const primaryHeaderLabel =
    activeTab === 'workbench'
      ? loading
        ? 'Evaluating...'
        : 'Generate Answer'
      : activeTab === 'harness'
        ? runningAll
          ? 'Running Suite...'
          : `Run All ${RAG_TEST_CASES.length} Cases`
        : activeTab === 'prompt'
          ? 'Open Workbench'
          : 'Open Test Harness';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-14 px-5 border-b border-slate-200 flex items-center">
          <button
            type="button"
            onClick={() => setActiveTab('workbench')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Verity
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 leading-relaxed">
          <div className="font-medium text-slate-700">
            Constrained RAG Gatekeeper
          </div>
          <p className="mt-1">
            Answers strictly from retrieved passages and abstains whenever evidence is missing.
          </p>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-14 px-5 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                Verity
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close menu"
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map(({ id, label, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTab(id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="h-14 sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 whitespace-nowrap shrink-0">
                Verity
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {activeNav.breadcrumb}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrimaryHeaderAction}
            disabled={
              (activeTab === 'workbench' && (loading || !query.trim())) ||
              (activeTab === 'harness' && runningAll)
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {(activeTab === 'workbench' || activeTab === 'harness') && (
              <Play className="w-3 h-3 fill-current" />
            )}
            <span>{primaryHeaderLabel}</span>
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'workbench' && (
            <WorkbenchView
              query={query}
              setQuery={setQuery}
              passages={passages}
              setPassages={setPassages}
              mode={mode}
              setMode={setMode}
              result={result}
              loading={loading}
              error={error}
              activePresetId={activePresetId}
              onSelectPreset={handleSelectPreset}
              onGenerate={handleGenerate}
              onInspectPrompt={() => setActiveTab('prompt')}
            />
          )}

          {activeTab === 'harness' && (
            <TestHarnessView
              mode={mode}
              setMode={setMode}
              evaluationsById={evaluationsById}
              runningIds={runningIds}
              runningAll={runningAll}
              evalError={evalError}
              onRunSingle={handleRunSingle}
              onRunAll={handleRunAll}
              onLoadInWorkbench={handleLoadInWorkbench}
            />
          )}

          {activeTab === 'prompt' && (
            <PromptInspectorView
              query={query}
              passages={passages}
              mode={mode}
              setMode={setMode}
            />
          )}

          {activeTab === 'docs' && <DesignDocsView />}
        </main>
      </div>
    </div>
  );
}
