import { Check, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  buildConstrainedUserPrompt,
  getSystemInstruction,
  REFERENCE_FUNCTION_SIGNATURE,
} from '../rag/promptTemplate';
import type { ConstraintMode, Passage } from '../rag/types';

interface PromptInspectorViewProps {
  query: string;
  passages: Passage[];
  mode: ConstraintMode;
  setMode: (m: ConstraintMode) => void;
}

const RESPONSE_SCHEMA_DISPLAY = `{
  "type": "OBJECT",
  "properties": {
    "verdict": {
      "type": "STRING",
      "enum": ["SUPPORTED", "PARTIAL", "INSUFFICIENT"]
    },
    "answer": { "type": "STRING" },
    "citedPassageIds": {
      "type": "ARRAY",
      "items": { "type": "STRING" }
    },
    "claims": {
      "type": "ARRAY",
      "items": {
        "type": "OBJECT",
        "properties": {
          "statement": { "type": "STRING" },
          "passageId": { "type": "STRING" },
          "quote": { "type": "STRING" }
        },
        "required": ["statement", "passageId", "quote"]
      }
    },
    "missingInformation": {
      "type": "ARRAY",
      "items": { "type": "STRING" }
    },
    "abstentionReason": { "type": "STRING" }
  },
  "required": [
    "verdict", "answer", "citedPassageIds",
    "claims", "missingInformation", "abstentionReason"
  ]
}`;

export function PromptInspectorView({
  query,
  passages,
  mode,
  setMode,
}: PromptInspectorViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const systemInstruction = useMemo(() => getSystemInstruction(mode), [mode]);
  const userPrompt = useMemo(
    () => buildConstrainedUserPrompt(query, passages, mode),
    [query, passages, mode]
  );

  const handleCopy = async (key: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Prompt Template & Function Interface
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Live rendering of the exact system instruction, XML-delimited user prompt, JSON output schema, and TypeScript function contract used by the server.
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
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: System Instruction & Live Rendered User Prompt */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  1. System Instruction
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Closed-world boundary, inline citation requirement, and explicit refusal rules.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('system', systemInstruction)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === 'system' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50/70 overflow-x-auto whitespace-pre-wrap">
              {systemInstruction}
            </pre>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  2. Rendered User Prompt (Live from Workbench)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {passages.filter((p) => p.text.trim().length > 0).length} non-empty passages · XML-escaped boundaries
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('user', userPrompt)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === 'user' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50/70 overflow-x-auto whitespace-pre-wrap">
              {userPrompt}
            </pre>
          </section>
        </div>

        {/* Right: Function Interface & JSON Schema */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  3. Generator Function Interface
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Deterministic pre-check + structured LLM call + post-verification.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('fn', REFERENCE_FUNCTION_SIGNATURE)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === 'fn' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50/70 overflow-x-auto whitespace-pre">
              {REFERENCE_FUNCTION_SIGNATURE}
            </pre>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  4. Structured Output Schema
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enforced via responseMimeType and responseSchema.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('schema', RESPONSE_SCHEMA_DISPLAY)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === 'schema' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50/70 overflow-x-auto whitespace-pre">
              {RESPONSE_SCHEMA_DISPLAY}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
