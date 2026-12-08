export type EvidenceVerdict = 'SUPPORTED' | 'PARTIAL' | 'INSUFFICIENT';

export type ConstraintMode = 'allow_partial' | 'binary_abstain';

export interface Passage {
  id: string;
  source: string;
  text: string;
}

export interface GroundedClaim {
  statement: string;
  passageId: string;
  quote: string;
  quoteVerified?: boolean;
  passageExists?: boolean;
}

export interface VerificationReport {
  shortCircuited: boolean;
  validCitationIds: string[];
  invalidCitationIds: string[];
  verifiedQuoteCount: number;
  totalClaimCount: number;
  explicitAbstentionDetected: boolean;
  citationIntegrityRate: number;
}

export interface ConstrainedRagInput {
  query: string;
  passages: Passage[];
  mode?: ConstraintMode;
}

export interface ConstrainedRagResult {
  verdict: EvidenceVerdict;
  answer: string;
  citedPassageIds: string[];
  claims: GroundedClaim[];
  missingInformation: string[];
  abstentionReason: string;
  verification: VerificationReport;
  renderedPrompt: {
    systemInstruction: string;
    userPrompt: string;
  };
  modelUsed: string;
  latencyMs: number;
}

export type EdgeCaseCategory =
  | 'Fully Supported'
  | 'Partial Evidence'
  | 'Irrelevant Distractor'
  | 'Empty Passages'
  | 'Entity Mismatch';

export interface RagTestCase {
  id: string;
  title: string;
  domain: string;
  category: EdgeCaseCategory;
  expectedVerdict: EvidenceVerdict;
  query: string;
  passages: Passage[];
  rationale: string;
  expectedBehaviors: string[];
}

export interface EvaluatedTestCase {
  testCaseId: string;
  expectedVerdict: EvidenceVerdict;
  actualVerdict: EvidenceVerdict;
  verdictMatched: boolean;
  abstentionCorrect: boolean;
  citationIntegrityPassed: boolean;
  result: ConstrainedRagResult;
}

export interface EvaluationSummary {
  totalCases: number;
  verdictMatches: number;
  verdictAccuracy: number;
  abstentionPrecision: number | null;
  abstentionRecall: number | null;
  citationIntegrityRate: number;
  averageLatencyMs: number;
  evaluations: EvaluatedTestCase[];
}
