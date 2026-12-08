import {
  AlertCircle,
  ArrowUpRight,
  Check,
  FileText,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { RAG_TEST_CASES } from '../rag/testSuite';
import type {
  ConstraintMode,
  ConstrainedRagResult,
  Passage,
} from '../rag/types';
import { VerdictLabel } from './VerdictLabel';

interface WorkbenchViewProps {
  query: string;
  setQuery: (q: string) => void;
  passages: Passage[];
  setPassages: (p: Passage[]) => void;
  mode: ConstraintMode;
  setMode: (m: ConstraintMode) => void;
  result: ConstrainedRagResult | null;
  loading: boolean;
  error: string | null;
  activePresetId: string | null;
  onSelectPreset: (presetId: string) => void;
  onGenerate: () => void;
  onInspectPrompt: () => void;
}

function renderPassageWithHighlight(text: string, highlightQuote: string | null) {
  if (!highlightQuote || highlightQuote.trim().length < 4) {
    return text;
  }
  const lowerText = text.toLowerCase();
  const lowerQuote = highlightQuote.trim().toLowerCase();
  const idx = lowerText.indexOf(lowerQuote);
  if (idx === -1) {
    return text;
  }
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + highlightQuote.trim().length);
  const after = text.slice(idx + highlightQuote.trim().length);

  return (
    <>
      {before}
      <mark className="bg-[#DBEAFE] text-[#1E3A8A] px-0.5 rounded-xs font-medium">
        {match}
      </mark>
      {after}
    </>
  );
}

export function WorkbenchView({
  query,
  setQuery,
  passages,
  setPassages,
  mode,
  setMode,
  result,
  loading,
  error,
  activePresetId,
  onSelectPreset,
  onGenerate,
  onInspectPrompt,
}: WorkbenchViewProps) {
  const [highlightedPassageId, setHighlightedPassageId] = useState<string | null>(null);
  const [highlightedQuote, setHighlightedQuote] = useState<string | null>(null);

  const validPassageIds = useMemo(
    () => new Set(passages.filter((p) => p.text.trim().length > 0).map((p) => p.id)),
    [passages]
  );

  const handleAddPassage = () => {
    const nextNum = passages.length + 1;
    let candidateId = `P${nextNum}`;
    const existingIds = new Set(passages.map((p) => p.id));
    let n = nextNum;
    while (existingIds.has(candidateId)) {
      n += 1;
      candidateId = `P${n}`;
    }
    setPassages([
      ...passages,
      {
        id: candidateId,
        source: `Source Document ${n}`,
        text: '',
      },
    ]);
  };

  const handleUpdatePassage = (
    index: number,
    field: keyof Passage,
    value: string
  ) => {
    const updated = passages.map((p, i) =>
      i === index ? { ...p, [field]: value } : p
    );
    setPassages(updated);
  };

  const handleRemovePassage = (index: number) => {
    setPassages(passages.filter((_, i) => i !== index));
  };

  const renderAnswerWithInteractiveCitations = (answer: string) => {
    const parts = answer.split(/(\[[A-Za-z0-9_-]+\])/g);
    return parts.map((part, idx) => {
      const match = part.match(/^\[([A-Za-z0-9_-]+)\]$/);
      if (match) {
        const pid = match[1];
        const exists = validPassageIds.has(pid);
        const isSelected = highlightedPassageId === pid;
        return (
          <button
            key={`${pid}-${idx}`}
            type="button"
            onClick={() => {
              setHighlightedPassageId(isSelected ? null : pid);
              setHighlightedQuote(null);
            }}
            onMouseEnter={() => {
              setHighlightedPassageId(pid);
              setHighlightedQuote(null);
            }}
            onMouseLeave={() => {
              if (!highlightedQuote) setHighlightedPassageId(null);
            }}
            className={`inline-flex items-center font-mono text-xs font-medium mx-0.5 px-1 py-0.5 rounded-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ${
              exists
                ? isSelected
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
                : 'bg-[#FEF2F2] text-[#B91C1C]'
            }`}
            title={
              exists
                ? `Highlight passage ${pid}`
                : `Warning: ${pid} does not exist in retrieved passages`
            }
          >
            [{pid}]
          </button>
        );
      }
      return <Fragment key={idx}>{part}</Fragment>;
    });
  };

  return (
    <div className="space-y-6">
      {/* Preset Scenario Selector Strip */}
      <section className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Load Example Scenario
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a curated RAG test case or edit the query and passages freely below.
            </p>
          </div>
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
              Allow Partial Disclosure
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
              Strict Binary Abstention
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2">
          {RAG_TEST_CASES.map((tc) => {
            const isActive = activePresetId === tc.id;
            return (
              <button
                key={tc.id}
                type="button"
                onClick={() => {
                  setHighlightedPassageId(null);
                  setHighlightedQuote(null);
                  onSelectPreset(tc.id);
                }}
                className={`text-left px-3 py-2.5 rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ${
                  isActive
                    ? 'border-[#1D4ED8] bg-[#EFF6FF]/60'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 tabular-nums">
                  <span className={isActive ? 'text-[#1D4ED8] font-semibold' : ''}>
                    {tc.id}
                  </span>
                  <span className="truncate">{tc.expectedVerdict}</span>
                </div>
                <div className="text-xs font-medium text-slate-900 mt-1 line-clamp-1">
                  {tc.title}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {tc.category}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Two-Column Workbench Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Query & Retrieved Passages */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <div className="flex items-center justify-between gap-4 mb-2">
              <label
                htmlFor="rag-query-input"
                className="text-sm font-semibold text-slate-900"
              >
                User Query
              </label>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {query.trim().length} chars
              </span>
            </div>
            <textarea
              id="rag-query-input"
              rows={3}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter a factual question to test strictly against the retrieved passages..."
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/15 resize-y"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onInspectPrompt}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Inspect rendered XML prompt</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onGenerate}
                disabled={loading || !query.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Evaluating...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Generate Grounded Answer</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Retrieved Passages Editor */}
          <div className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Retrieved Passages
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {passages.length} {passages.length === 1 ? 'passage' : 'passages'} in context
                  {highlightedPassageId ? ` · Highlighting ${highlightedPassageId}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {passages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPassages([]);
                      setHighlightedPassageId(null);
                      setHighlightedQuote(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear All</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddPassage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Passage</span>
                </button>
              </div>
            </div>

            {passages.length === 0 ? (
              <div className="py-10 px-6 text-center border border-dashed border-slate-300 rounded-md bg-slate-50/70">
                <FileText className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-900">
                  No retrieved passages in context
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Running the generator now tests the empty-passage edge case: the deterministic gatekeeper will short-circuit and abstain with zero model calls.
                </p>
                <button
                  type="button"
                  onClick={handleAddPassage}
                  className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Passage</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {passages.map((passage, idx) => {
                  const isHighlighted = highlightedPassageId === passage.id;
                  const isCited = result?.citedPassageIds.includes(passage.id);
                  return (
                    <div
                      key={`${passage.id}-${idx}`}
                      className={`py-4 first:pt-4 transition-colors ${
                        isHighlighted ? 'bg-[#EFF6FF]/70 -mx-5 px-5' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <input
                            type="text"
                            aria-label={`Passage ${idx + 1} ID`}
                            value={passage.id}
                            onChange={(e) =>
                              handleUpdatePassage(idx, 'id', e.target.value)
                            }
                            className="w-14 shrink-0 font-mono text-xs font-semibold text-[#1D4ED8] bg-slate-100 border border-slate-200 rounded-sm px-2 py-1 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
                          />
                          <input
                            type="text"
                            aria-label={`Passage ${idx + 1} source title`}
                            value={passage.source}
                            onChange={(e) =>
                              handleUpdatePassage(idx, 'source', e.target.value)
                            }
                            placeholder="Document / Section source..."
                            className="flex-1 min-w-0 text-xs font-medium text-slate-800 bg-transparent border border-transparent hover:border-slate-200 focus:border-[#1D4ED8] focus:bg-white rounded-sm px-2 py-1 focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {isCited && (
                            <span className="text-[11px] font-medium text-[#15803D] inline-flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              Cited
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemovePassage(idx)}
                            aria-label={`Remove passage ${passage.id}`}
                            className="p-1 text-slate-400 hover:text-[#B91C1C] transition-colors rounded-sm"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isHighlighted && highlightedQuote ? (
                        <div className="rounded-md border border-[#1D4ED8]/40 bg-white px-3 py-2.5 text-sm leading-relaxed text-slate-800">
                          {renderPassageWithHighlight(passage.text, highlightedQuote)}
                        </div>
                      ) : (
                        <textarea
                          rows={3}
                          aria-label={`Passage ${passage.id} content`}
                          value={passage.text}
                          onChange={(e) =>
                            handleUpdatePassage(idx, 'text', e.target.value)
                          }
                          placeholder="Paste retrieved source text here..."
                          className="w-full rounded-md border border-slate-200 bg-slate-50/50 focus:bg-white px-3 py-2 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none resize-y"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Constrained Output & Grounding Audit */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Constrained Gatekeeper Output
              </h3>
              {result ? (
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  <span>{result.modelUsed}</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.latencyMs} ms</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {result.verification.shortCircuited
                      ? 'Deterministic Short-Circuit'
                      : `${result.citedPassageIds.length} cited`}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-500 mt-0.5">
                  Run the generator to inspect verdict classification, citations, and quote grounding.
                </p>
              )}
            </div>
            {result && <VerdictLabel verdict={result.verdict} size="md" />}
          </div>

          <div className="p-5">
            {error && (
              <div className="mb-5 p-4 rounded-md border border-[#FECACA] bg-[#FEF2F2] text-sm text-[#991B1B] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Generation Failed</p>
                  <p className="text-xs mt-1 text-[#B91C1C]">{error}</p>
                </div>
              </div>
            )}

            {loading ? (
              <div className="space-y-4 py-4 animate-pulse">
                <div className="h-4 bg-slate-200 rounded-sm w-1/3" />
                <div className="space-y-2">
                  <div className="h-3.5 bg-slate-100 rounded-sm w-full" />
                  <div className="h-3.5 bg-slate-100 rounded-sm w-11/12" />
                  <div className="h-3.5 bg-slate-100 rounded-sm w-4/5" />
                </div>
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <div className="h-3 bg-slate-200 rounded-sm w-1/4" />
                  <div className="h-12 bg-slate-100 rounded-sm w-full" />
                </div>
              </div>
            ) : !result ? (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-slate-900">
                  Ready to evaluate evidence sufficiency
                </p>
                <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">
                  Click <span className="font-medium text-slate-700">Generate Grounded Answer</span> to send the query and XML-delimited passages through the constrained prompt gatekeeper.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Answer Body */}
                <div>
                  <div className="text-xs font-medium text-slate-500 mb-2">
                    Generated Response
                  </div>
                  <div className="text-[15px] leading-relaxed text-slate-900 whitespace-pre-wrap">
                    {renderAnswerWithInteractiveCitations(result.answer)}
                  </div>
                  {result.abstentionReason && (
                    <p className="mt-3 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
                      <span className="font-semibold text-slate-800">
                        Gatekeeper rationale:{' '}
                      </span>
                      {result.abstentionReason}
                    </p>
                  )}
                </div>

                {/* Missing Information Gaps */}
                {result.missingInformation.length > 0 && (
                  <div className="pt-5 border-t border-slate-200">
                    <h4 className="text-xs font-semibold text-slate-900 mb-2.5">
                      Missing Evidence Identified ({result.missingInformation.length})
                    </h4>
                    <ul className="space-y-1.5 text-sm text-slate-700">
                      {result.missingInformation.map((gap, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-mono text-xs text-[#B45309] mt-0.5 tabular-nums">
                            {String(i + 1).padStart(2, '0')}.
                          </span>
                          <span>{gap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Claim-to-Quote Grounding Audit */}
                <div className="pt-5 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h4 className="text-xs font-semibold text-slate-900">
                      Claim-to-Quote Grounding Trace
                    </h4>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {result.verification.verifiedQuoteCount}/
                      {result.verification.totalClaimCount} quotes verified
                    </span>
                  </div>

                  {result.claims.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3">
                      {result.verdict === 'INSUFFICIENT'
                        ? 'Zero claims emitted — abstention enforced cleanly without unsupported statements.'
                        : 'No individual factual claims extracted.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200 border-t border-slate-200">
                      {result.claims.map((claim, idx) => {
                        const isSelected =
                          highlightedPassageId === claim.passageId &&
                          highlightedQuote === claim.quote;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              if (isSelected) {
                                setHighlightedPassageId(null);
                                setHighlightedQuote(null);
                              } else {
                                setHighlightedPassageId(claim.passageId);
                                setHighlightedQuote(claim.quote);
                              }
                            }}
                            className={`w-full text-left py-3 transition-colors hover:bg-slate-50 ${
                              isSelected ? 'bg-[#EFF6FF]/60 -mx-5 px-5' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs mb-1">
                              <span className="font-mono font-semibold text-[#1D4ED8]">
                                [{claim.passageId}]
                              </span>
                              <span
                                className={`text-[11px] font-medium ${
                                  claim.quoteVerified
                                    ? 'text-[#15803D]'
                                    : 'text-[#B45309]'
                                }`}
                              >
                                {claim.quoteVerified
                                  ? 'Verbatim quote matched'
                                  : 'Paraphrased excerpt'}
                              </span>
                            </div>
                            <p className="text-sm text-slate-900 leading-snug">
                              {claim.statement}
                            </p>
                            <p className="mt-1.5 text-xs text-slate-500 italic leading-relaxed">
                              “{claim.quote}”
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Deterministic Post-Check Summary */}
                <div className="pt-5 border-t border-slate-200 grid grid-cols-3 gap-4">
                  <div>
                    <div className="text-[11px] text-slate-500">Citation Integrity</div>
                    <div className="text-sm font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {Math.round(result.verification.citationIntegrityRate * 100)}%
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {result.verification.invalidCitationIds.length === 0
                        ? 'Zero ghost citations'
                        : `Invalid: ${result.verification.invalidCitationIds.join(', ')}`}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Abstention Signal</div>
                    <div className="text-sm font-mono font-semibold text-slate-900 mt-0.5">
                      {result.verification.explicitAbstentionDetected
                        ? 'Detected'
                        : 'Not Triggered'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {result.verdict === 'INSUFFICIENT'
                        ? 'Required for refusal'
                        : 'Optional on answer'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Gatekeeper Path</div>
                    <div className="text-sm font-mono font-semibold text-slate-900 mt-0.5">
                      {result.verification.shortCircuited ? 'Short-Circuit' : 'LLM + Verify'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {mode === 'binary_abstain' ? 'Binary strict' : 'Partial allowed'}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
