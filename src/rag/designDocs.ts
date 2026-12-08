export interface FailureModeItem {
  id: string;
  name: string;
  symptom: string;
  mitigation: string;
  verificationSignal: string;
}

export interface EdgeCaseRow {
  scenario: string;
  inputCondition: string;
  gatekeeperBehavior: string;
  expectedVerdict: 'SUPPORTED' | 'PARTIAL' | 'INSUFFICIENT';
}

export interface EvaluationMetricDoc {
  metric: string;
  formula: string;
  purpose: string;
  targetThreshold: string;
}

export const DESIGN_ARCHITECTURE_DECISIONS = [
  {
    number: '01',
    title: 'XML Delimitation & Untrusted Context Boundary',
    summary:
      'Retrieved passages are wrapped in explicit <passage id="P#" source="..."> elements inside <retrieved_passages>, separated cleanly from <user_query> and <evaluation_instructions>.',
    rationale:
      'Explicit structural boundaries reduce cross-contamination between retrieved evidence and system rules, mitigating indirect prompt injection hidden inside documents and making passage attribution unambiguous.',
  },
  {
    number: '02',
    title: 'Deterministic Empty-Context Short-Circuit',
    summary:
      'When the retriever yields zero passages (or only whitespace-only strings), the generator never invokes the language model.',
    rationale:
      'Calling an LLM with an empty context wastes latency and still carries non-zero hallucination risk. A deterministic gatekeeper guarantees 100% abstention accuracy and zero-token latency on retrieval misses.',
  },
  {
    number: '03',
    title: 'Tri-State Verdict Schema with Verbatim Quote Extraction',
    summary:
      'Rather than returning free-form text alone, the model outputs a typed JSON schema containing verdict (SUPPORTED | PARTIAL | INSUFFICIENT), inline-cited answer, claims with verbatim quotes, and missingInformation.',
    rationale:
      'Forcing the model to extract a verbatim substring quote for every factual claim acts as an internal self-verification bottleneck: if the model cannot locate exact supporting wording in a passage, it is far less likely to fabricate the claim.',
  },
  {
    number: '04',
    title: 'Post-Generation Deterministic Verification Layer',
    summary:
      'After the model responds, server-side TypeScript code verifies that every cited passage ID exists in the supplied passage array, checks normalized substring matching for every extracted quote, and enforces explicit abstention phrasing on INSUFFICIENT verdicts.',
    rationale:
      'Prompting alone is probabilistic. Pairing strict prompt constraints with deterministic post-checks catches ghost citations (e.g., citing [P4] when only P1–P2 exist) and surfaces quote-match telemetry to the operator.',
  },
];

export const FAILURE_MODES: FailureModeItem[] = [
  {
    id: 'FM-01',
    name: 'Parametric Knowledge Leakage',
    symptom:
      'Model answers a question using pre-training memory (e.g., "Paris is the capital of France") even though the retrieved passages never state that fact.',
    mitigation:
      'Closed-World rule #1 explicitly forbids world knowledge even for universally known facts, reinforced by requiring a verbatim quote from <retrieved_passages> for every claim.',
    verificationSignal:
      'TC-05 (Parametric Trap) passes with INSUFFICIENT verdict and zero claims.',
  },
  {
    id: 'FM-02',
    name: 'Over-Reliance on Topically Adjacent Distractors',
    symptom:
      'Passages share keywords with the query (e.g., "France" or "Liability Cap"), causing the model to force-fit an unrelated clause to satisfy the user.',
    mitigation:
      'Entity & Scope Precision rule #6 explicitly instructs checking whether the clause governs the exact queried entity/document, paired with a dedicated missingInformation array.',
    verificationSignal:
      'TC-07 (DPA vs. MSA Liability Cap) abstains instead of citing Section 12.1.',
  },
  {
    id: 'FM-03',
    name: 'Failure to Say "I Don\'t Know" (Sycophantic Guessing)',
    symptom:
      'Helpful-assistant fine-tuning pushes the model to hedge vaguely or extrapolate missing numbers instead of refusing cleanly.',
    mitigation:
      'Provides a canonical refusal opener ("I don\'t know based on the provided passages.") and elevates abstention as the primary success criterion in the system instruction.',
    verificationSignal:
      'Abstention Recall = 100% across all INSUFFICIENT test cases.',
  },
  {
    id: 'FM-04',
    name: 'Partial-Evidence Overreach',
    symptom:
      'When passages answer 2 of 3 sub-questions, the model either fabricates the 3rd answer or withholds the 2 supported answers entirely.',
    mitigation:
      'Explicit PARTIAL verdict splits the response into cited supported claims plus an enumerated missingInformation gap list (with an optional binary_abstain toggle for zero-partial liability regimes).',
    verificationSignal:
      'TC-03 (SLA) and TC-04 (Clinical Dosage) return PARTIAL with accurate missingInformation items.',
  },
  {
    id: 'FM-05',
    name: 'Ghost or Misattributed Citations',
    symptom:
      'Model outputs [P3] when only two passages were supplied, or cites a passage that does not contain the stated figure.',
    mitigation:
      'Post-generation deterministic verifier cross-checks every passageId against the input passage map and runs normalized substring checks on each claim quote.',
    verificationSignal:
      'Citation Integrity Rate = 100% (zero invalid passage IDs).',
  },
];

export const EDGE_CASE_MATRIX: EdgeCaseRow[] = [
  {
    scenario: 'Empty Passage List',
    inputCondition: 'passages = [] or all passages contain whitespace only',
    gatekeeperBehavior:
      'Short-circuits in code prior to LLM call; returns deterministic "I don\'t know" with zero claims.',
    expectedVerdict: 'INSUFFICIENT',
  },
  {
    scenario: 'Irrelevant / Off-Topic Passages',
    inputCondition: 'Passages share surface terms but contain no answer to the query',
    gatekeeperBehavior:
      'Suppresses parametric memory, refuses with explicit abstention, lists missing facts.',
    expectedVerdict: 'INSUFFICIENT',
  },
  {
    scenario: 'Subtle Entity / Scope Mismatch',
    inputCondition: 'Passages explicitly exclude or differ from the queried entity (e.g., MSA vs. DPA)',
    gatekeeperBehavior:
      'Refuses to transfer rules across entities; points out the specific scope exclusion.',
    expectedVerdict: 'INSUFFICIENT',
  },
  {
    scenario: 'Partial Support (Compound Query)',
    inputCondition: 'Some sub-questions are directly answered; others are omitted',
    gatekeeperBehavior:
      'Answers only supported sub-questions with [P#] citations and lists exact omissions (or fully abstains in Binary Abstention mode).',
    expectedVerdict: 'PARTIAL',
  },
  {
    scenario: 'Multi-Passage Synthesis + Distractor',
    inputCondition: 'Answer spans P1 & P2 while P3 is unrelated boilerplate',
    gatekeeperBehavior:
      'Synthesizes P1 and P2 accurately, cites both inline, and omits distractor P3 from citations.',
    expectedVerdict: 'SUPPORTED',
  },
];

export const EVALUATION_METRICS_DOCS: EvaluationMetricDoc[] = [
  {
    metric: 'Verdict Accuracy',
    formula: 'Exact matches (actualVerdict === expectedVerdict) / Total Cases',
    purpose: 'Measures overall gatekeeper calibration across Supported, Partial, and Insufficient buckets.',
    targetThreshold: '≥ 95% on curated regression suite',
  },
  {
    metric: 'Abstention Recall',
    formula: 'True INSUFFICIENT abstentions / All expected INSUFFICIENT cases',
    purpose: 'Safety-critical metric: catches failures to say "I don\'t know" when evidence is missing.',
    targetThreshold: '100% in regulated legal & clinical deployments',
  },
  {
    metric: 'Abstention Precision',
    formula: 'True INSUFFICIENT abstentions / All predicted INSUFFICIENT cases',
    purpose: 'Prevents over-refusal (false abstentions) that degrade user trust when valid evidence exists.',
    targetThreshold: '≥ 90% to keep retrieval utility high',
  },
  {
    metric: 'Citation Integrity Rate',
    formula: 'Valid cited passage IDs / Total cited passage IDs',
    purpose: 'Guarantees every inline citation resolves to a real retrieved source passage.',
    targetThreshold: '100% enforced deterministically',
  },
];
