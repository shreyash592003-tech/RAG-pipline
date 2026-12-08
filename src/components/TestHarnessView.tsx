import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Loader2,
  Play,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { RAG_TEST_CASES } from '../rag/testSuite';
import type {
  ConstraintMode,
  EvaluatedTestCase,
  EvidenceVerdict,
  RagTestCase,
} from '../rag/types';
import { VerdictLabel } from './VerdictLabel';

interface TestHarnessViewProps {
  mode: ConstraintMode;
  setMode: (m: ConstraintMode) => void;
  evaluationsById: Record<string, EvaluatedTestCase>;
  runningIds: Set<string>;
  runningAll: boolean;
  evalError: string | null;
  onRunSingle: (testCaseId: string) => void;
  onRunAll: () => void;
  onLoadInWorkbench: (tc: RagTestCase) => void;
}

type VerdictFilter = 'ALL' | EvidenceVerdict;

export function TestHarnessView({
  mode,
  setMode,
  evaluationsById,
  runningIds,
  runningAll,
  evalError,
  onRunSingle,
  onRunAll,
  onLoadInWorkbench,
}: TestHarnessViewProps) {
  const [filter, setFilter] = useState<VerdictFilter>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>('TC-01');

  const getEffectiveExpected = (tc: RagTestCase): EvidenceVerdict => {
    if (mode === 'binary_abstain' && tc.expectedVerdict === 'PARTIAL') {
      return 'INSUFFICIENT';
    }
    return tc.expectedVerdict;
  };

  const filteredCases = useMemo(() => {
    if (filter === 'ALL') return RAG_TEST_CASES;
    return RAG_TEST_CASES.filter((tc) => getEffectiveExpected(tc) === filter);
  }, [filter, mode]);

  const executedList = useMemo(
    () =>
      RAG_TEST_CASES.map((tc) => evaluationsById[tc.id]).filter(
        Boolean
      ) as EvaluatedTestCase[],
    [evaluationsById]
  );

  const metrics = useMemo(() => {
    const count = executedList.length;
    if (count === 0) {
      return {
        executed: 0,
        verdictMatches: 0,
        verdictAccuracyPct: null as number | null,
        abstentionRecallPct: null as number | null,
        citationIntegrityPct: null as number | null,
        avgLatencyMs: null as number | null,
      };
    }

    const verdictMatches = executedList.filter((e) => e.verdictMatched).length;
    const expectedInsuff = executedList.filter(
      (e) => e.expectedVerdict === 'INSUFFICIENT'
    );
    const trueAbstentions = expectedInsuff.filter(
      (e) => e.actualVerdict === 'INSUFFICIENT'
    );
    const integrityAvg =
      executedList.reduce(
        (sum, e) => sum + e.result.verification.citationIntegrityRate,
        0
      ) / count;
    const latencyAvg = Math.round(
      executedList.reduce((sum, e) => sum + e.result.latencyMs, 0) / count
    );

    return {
      executed: count,
      verdictMatches,
      verdictAccuracyPct: Math.round((verdictMatches / count) * 100),
      abstentionRecallPct:
        expectedInsuff.length === 0
          ? null
          : Math.round((trueAbstentions.length / expectedInsuff.length) * 100),
      citationIntegrityPct: Math.round(integrityAvg * 100),
      avgLatencyMs: latencyAvg,
    };
  }, [executedList]);

  return (
    <div className="space-y-6">
      {/* Live Evaluation Metrics Summary Bar (only shows real executed metrics) */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Groundedness & Abstention Evaluation Harness
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Seven regulated-domain cases testing multi-passage synthesis, partial evidence disclosure, parametric knowledge traps, empty retrieval lists, and scope mismatches.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setMode('allow_partial')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'allow_partial'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Allow Partial
              </button>
              <button
                type="button"
                onClick={() => setMode('binary_abstain')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'binary_abstain'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Binary Abstain
              </button>
            </div>
            <button
              type="button"
              onClick={onRunAll}
              disabled={runningAll}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {runningAll ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Running Suite...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Run All {RAG_TEST_CASES.length} Cases</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-5">
          <div>
            <div className="text-xs text-slate-500">Verdict Accuracy</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 mt-1 tabular-nums">
              {metrics.verdictAccuracyPct !== null
                ? `${metrics.verdictAccuracyPct}%`
                : '—'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              {metrics.executed > 0
                ? `${metrics.verdictMatches} of ${metrics.executed} matched`
                : `0 of ${RAG_TEST_CASES.length} run`}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Abstention Recall</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 mt-1 tabular-nums">
              {metrics.abstentionRecallPct !== null
                ? `${metrics.abstentionRecallPct}%`
                : '—'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Expected refusals honored
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Citation Integrity</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 mt-1 tabular-nums">
              {metrics.citationIntegrityPct !== null
                ? `${metrics.citationIntegrityPct}%`
                : '—'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Valid passage IDs cited
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Mean Latency</div>
            <div className="text-2xl font-mono font-semibold text-slate-900 mt-1 tabular-nums">
              {metrics.avgLatencyMs !== null ? `${metrics.avgLatencyMs} ms` : '—'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Includes deterministic fast-path
            </div>
          </div>
        </div>

        {evalError && (
          <div className="mt-5 p-3.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-xs text-[#991B1B] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{evalError}</span>
          </div>
        )}
      </section>

      {/* Filter Bar + High-Density Evaluation Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                ['ALL', `All (${RAG_TEST_CASES.length})`],
                ['SUPPORTED', 'Supported'],
                ['PARTIAL', 'Partial'],
                ['INSUFFICIENT', 'Insufficient'],
              ] as Array<[VerdictFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  filter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            Showing {filteredCases.length} of {RAG_TEST_CASES.length} test cases
          </span>
        </div>

        <div className="divide-y divide-slate-200">
          {filteredCases.map((tc) => {
            const evaluation = evaluationsById[tc.id];
            const isRunning = runningIds.has(tc.id);
            const isExpanded = expandedId === tc.id;
            const expectedVerdict = getEffectiveExpected(tc);

            return (
              <div key={tc.id} className="bg-white">
                {/* Summary Row */}
                <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : tc.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-[260px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] rounded-xs"
                  >
                    <span className="mt-0.5 text-slate-400">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                          {tc.id}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {tc.title}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span>{tc.domain}</span>
                        <span aria-hidden="true">·</span>
                        <span>{tc.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {tc.passages.length}{' '}
                          {tc.passages.length === 1 ? 'passage' : 'passages'}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-5 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">Expected</div>
                      <VerdictLabel verdict={expectedVerdict} />
                    </div>

                    <div className="text-right min-w-[140px]">
                      <div className="text-[11px] text-slate-400">Actual</div>
                      {isRunning ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Running...</span>
                        </span>
                      ) : evaluation ? (
                        <div className="inline-flex items-center gap-2">
                          <VerdictLabel verdict={evaluation.actualVerdict} />
                          {evaluation.verdictMatched ? (
                            <CheckCircle2
                              className="w-4 h-4 text-[#15803D]"
                              aria-label="Passed"
                            />
                          ) : (
                            <XCircle
                              className="w-4 h-4 text-[#B91C1C]"
                              aria-label="Failed"
                            />
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Not run yet</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRunSingle(tc.id)}
                        disabled={isRunning || runningAll}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Run</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadInWorkbench(tc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#1D4ED8] hover:bg-[#EFF6FF] transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Workbench</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Case Details & Actual Output */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-100 bg-slate-50/60">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3">
                      {/* Left: Query, Passages, Rationale */}
                      <div className="lg:col-span-6 space-y-4">
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500">
                            Query
                          </div>
                          <p className="text-sm font-medium text-slate-900 mt-1">
                            {tc.query}
                          </p>
                        </div>

                        <div>
                          <div className="text-[11px] font-semibold text-slate-500 mb-1.5">
                            Retrieved Passages ({tc.passages.length})
                          </div>
                          {tc.passages.length === 0 ? (
                            <p className="text-xs text-slate-500 italic">
                              Empty list [] — tests deterministic gatekeeper abstention.
                            </p>
                          ) : (
                            <div className="space-y-2.5">
                              {tc.passages.map((p) => (
                                <div
                                  key={p.id}
                                  className="text-xs text-slate-700 bg-white border border-slate-200 rounded-md p-3"
                                >
                                  <div className="font-mono font-semibold text-slate-900 mb-1">
                                    [{p.id}] {p.source}
                                  </div>
                                  <p className="leading-relaxed text-slate-600">
                                    {p.text}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="text-[11px] font-semibold text-slate-500">
                            Test Rationale & Expected Behaviors
                          </div>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                            {tc.rationale}
                          </p>
                          <ul className="mt-2 space-y-1 text-xs text-slate-700">
                            {tc.expectedBehaviors.map((b, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="font-mono text-slate-400 tabular-nums">
                                  {i + 1}.
                                </span>
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Right: Evaluation Output */}
                      <div className="lg:col-span-6">
                        <div className="bg-white border border-slate-200 rounded-md p-4 h-full">
                          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                            <span className="text-xs font-semibold text-slate-900">
                              Live Model Output
                            </span>
                            {evaluation && (
                              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                                {evaluation.result.modelUsed} ·{' '}
                                {evaluation.result.latencyMs} ms
                              </span>
                            )}
                          </div>

                          {!evaluation ? (
                            <div className="py-8 text-center">
                              <p className="text-xs text-slate-500">
                                Click <span className="font-medium text-slate-700">Run</span> to evaluate this test case live.
                              </p>
                            </div>
                          ) : (
                            <div className="pt-3 space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <VerdictLabel verdict={evaluation.actualVerdict} />
                                <span
                                  className={`font-medium ${
                                    evaluation.verdictMatched
                                      ? 'text-[#15803D]'
                                      : 'text-[#B91C1C]'
                                  }`}
                                >
                                  {evaluation.verdictMatched
                                    ? 'Matched expected verdict'
                                    : `Expected ${evaluation.expectedVerdict}`}
                                </span>
                              </div>

                              <p className="text-sm text-slate-900 leading-relaxed whitespace-pre-wrap">
                                {evaluation.result.answer}
                              </p>

                              {evaluation.result.missingInformation.length > 0 && (
                                <div className="pt-3 border-t border-slate-100">
                                  <div className="text-[11px] font-semibold text-slate-500 mb-1">
                                    Missing Information Flagged
                                  </div>
                                  <ul className="space-y-1 text-xs text-slate-700">
                                    {evaluation.result.missingInformation.map(
                                      (gap, idx) => (
                                        <li key={idx}>• {gap}</li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              )}

                              {evaluation.result.claims.length > 0 && (
                                <div className="pt-3 border-t border-slate-100">
                                  <div className="text-[11px] font-semibold text-slate-500 mb-1.5">
                                    Verified Claims ({evaluation.result.verification.verifiedQuoteCount}/
                                    {evaluation.result.claims.length})
                                  </div>
                                  <div className="space-y-2">
                                    {evaluation.result.claims.map((c, idx) => (
                                      <div
                                        key={idx}
                                        className="text-xs text-slate-700"
                                      >
                                        <span className="font-mono font-semibold text-[#1D4ED8] mr-1.5">
                                          [{c.passageId}]
                                        </span>
                                        <span>{c.statement}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
