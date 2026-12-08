import {
  DESIGN_ARCHITECTURE_DECISIONS,
  EDGE_CASE_MATRIX,
  EVALUATION_METRICS_DOCS,
  FAILURE_MODES,
} from '../rag/designDocs';
import { VerdictLabel } from './VerdictLabel';

export function DesignDocsView() {
  return (
    <div className="space-y-8 max-w-5xl">
      {/* Editorial Intro */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Architecture & Failure-Mode Mitigation Specification
        </h2>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-3xl">
          In regulated customer support, legal research, and clinical environments, a Retrieval-Augmented Generation pipeline is only as trustworthy as its final gatekeeper. This document details the prompt constraints, deterministic guardrails, edge-case handling, and evaluation metrics implemented in Verity.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-slate-200">
          {DESIGN_ARCHITECTURE_DECISIONS.map((item) => (
            <div key={item.number} className="space-y-2">
              <div className="text-xs font-mono font-semibold text-[#1D4ED8] tabular-nums">
                {item.number}.
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {item.summary}
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                {item.rationale}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Failure Modes & Mitigations */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Common RAG Failure Modes & Mitigations
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            How the prompt template and post-generation verification layer neutralize five high-risk hallucination patterns.
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {FAILURE_MODES.map((fm) => (
            <div
              key={fm.id}
              className="px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-4"
            >
              <div className="lg:col-span-3">
                <div className="font-mono text-xs text-slate-400 tabular-nums">
                  {fm.id}
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">
                  {fm.name}
                </div>
              </div>
              <div className="lg:col-span-3">
                <div className="text-[11px] font-semibold text-slate-500 mb-1">
                  Failure Symptom
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {fm.symptom}
                </p>
              </div>
              <div className="lg:col-span-4">
                <div className="text-[11px] font-semibold text-slate-500 mb-1">
                  Implemented Mitigation
                </div>
                <p className="text-xs text-slate-800 leading-relaxed">
                  {fm.mitigation}
                </p>
              </div>
              <div className="lg:col-span-2">
                <div className="text-[11px] font-semibold text-slate-500 mb-1">
                  Harness Check
                </div>
                <p className="text-xs font-mono text-[#1D4ED8] leading-relaxed">
                  {fm.verificationSignal}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Edge-Case Handling Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Edge-Case Handling Matrix
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Expected gatekeeper behavior across retrieval failures, distractors, and incomplete evidence.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Scenario</th>
                <th className="py-3 px-4">Input Condition</th>
                <th className="py-3 px-4">Gatekeeper Behavior</th>
                <th className="py-3 px-6 text-right">Expected Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {EDGE_CASE_MATRIX.map((row) => (
                <tr key={row.scenario} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-6 font-semibold text-slate-900 whitespace-nowrap">
                    {row.scenario}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">
                    {row.inputCondition}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 leading-relaxed">
                    {row.gatekeeperBehavior}
                  </td>
                  <td className="py-3.5 px-6 text-right">
                    <VerdictLabel verdict={row.expectedVerdict} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Evaluation Methodology */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Groundedness Evaluation Rubric
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Quantitative criteria used in the Test Harness to audit claim precision and abstention reliability.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Metric</th>
                <th className="py-3 px-4">Definition</th>
                <th className="py-3 px-4">Why It Matters</th>
                <th className="py-3 px-6 text-right">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {EVALUATION_METRICS_DOCS.map((m) => (
                <tr key={m.metric} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-6 font-semibold text-slate-900 whitespace-nowrap">
                    {m.metric}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600">
                    {m.formula}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 leading-relaxed">
                    {m.purpose}
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                    {m.targetThreshold}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
