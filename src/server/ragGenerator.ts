import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  buildConstrainedUserPrompt,
  getSystemInstruction,
} from '../rag/promptTemplate';
import type {
  ConstrainedRagInput,
  ConstrainedRagResult,
  EvidenceVerdict,
  GroundedClaim,
  Passage,
} from '../rag/types';

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets to run live generation.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function verifyQuoteInPassage(quote: string, passageText: string): boolean {
  const normQuote = normalizeForMatch(quote);
  if (normQuote.length < 4) return false;
  const normPassage = normalizeForMatch(passageText);
  if (normPassage.includes(normQuote)) return true;

  // Fallback: strip trailing punctuation or ellipses from quote and re-check
  const stripped = normQuote.replace(/^\.+|\.+$/g, '').trim();
  if (stripped.length >= 4 && normPassage.includes(stripped)) return true;

  // Check if at least 80% of quote tokens appear in sequence / inside passage
  const tokens = stripped.split(' ').filter((t) => t.length > 2);
  if (tokens.length === 0) return false;
  const matched = tokens.filter((t) => normPassage.includes(t)).length;
  return matched / tokens.length >= 0.85;
}

function detectsExplicitAbstention(answer: string): boolean {
  const lower = answer.toLowerCase();
  const patterns = [
    "i don't know",
    'i do not know',
    'cannot answer',
    'cannot determine',
    'insufficient information',
    'not provided in the',
    'not stated in the',
    'does not contain',
    'do not contain',
    'no passages were provided',
    'no source passages',
  ];
  return patterns.some((p) => lower.includes(p));
}

function extractInlineCitationIds(answer: string): string[] {
  const matches = answer.match(/\[([A-Za-z0-9_-]+)\]/g) || [];
  const unique = new Set<string>();
  for (const m of matches) {
    unique.add(m.slice(1, -1));
  }
  return Array.from(unique);
}

interface RawGeminiRagPayload {
  verdict: EvidenceVerdict;
  answer: string;
  citedPassageIds: string[];
  claims: Array<{
    statement: string;
    passageId: string;
    quote: string;
  }>;
  missingInformation: string[];
  abstentionReason: string;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiWithRetry(
  systemInstruction: string,
  userPrompt: string,
  maxAttempts = 3
): Promise<RawGeminiRagPayload> {
  const ai = getGeminiClient();
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verdict: {
                type: Type.STRING,
                enum: ['SUPPORTED', 'PARTIAL', 'INSUFFICIENT'],
                description:
                  'SUPPORTED if all parts of the query are answered; PARTIAL if only some parts are answered; INSUFFICIENT if passages lack the required evidence.',
              },
              answer: {
                type: Type.STRING,
                description:
                  'Grounded answer with inline [P#] citations, or an explicit "I don\'t know based on the provided passages." refusal.',
              },
              citedPassageIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'IDs of passages actually cited in the answer.',
              },
              claims: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    statement: {
                      type: Type.STRING,
                      description: 'A single atomic factual claim made in the answer.',
                    },
                    passageId: {
                      type: Type.STRING,
                      description: 'The exact passage ID supporting this claim.',
                    },
                    quote: {
                      type: Type.STRING,
                      description:
                        'A short verbatim excerpt copied directly from the cited passage proving this claim.',
                    },
                  },
                  required: ['statement', 'passageId', 'quote'],
                },
                description:
                  'Atomic factual claims mapped to supporting passage IDs and verbatim quotes. Must be empty when verdict is INSUFFICIENT.',
              },
              missingInformation: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Specific facts requested by the query that are absent or excluded in the passages.',
              },
              abstentionReason: {
                type: Type.STRING,
                description:
                  'Brief explanation of why the generator abstained or issued a partial response. Empty string if SUPPORTED.',
              },
            },
            required: [
              'verdict',
              'answer',
              'citedPassageIds',
              'claims',
              'missingInformation',
              'abstentionReason',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Model returned an empty response payload.');
      }
      return JSON.parse(rawText) as RawGeminiRagPayload;
    } catch (err: unknown) {
      lastError = err;
      const anyErr = err as { status?: number; message?: string };
      const status = anyErr?.status;
      const msg = anyErr?.message || '';
      const isTransient =
        status === 429 ||
        status === 503 ||
        status === 500 ||
        msg.includes('"code":503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('"code":429') ||
        msg.includes('RESOURCE_EXHAUSTED');
      if (attempt < maxAttempts && isTransient) {
        await sleep(600 * Math.pow(2, attempt - 1));
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Failed to generate constrained answer.');
}

export async function generateConstrainedAnswer(
  input: ConstrainedRagInput
): Promise<ConstrainedRagResult> {
  const start = Date.now();
  const mode = input.mode ?? 'allow_partial';
  const trimmedQuery = input.query.trim();

  if (!trimmedQuery) {
    throw new Error('Query must not be empty.');
  }

  const validPassages: Passage[] = (input.passages || [])
    .map((p, idx) => ({
      id: (p.id || `P${idx + 1}`).trim(),
      source: (p.source || `Passage ${idx + 1}`).trim(),
      text: (p.text || '').trim(),
    }))
    .filter((p) => p.text.length > 0);

  const systemInstruction = getSystemInstruction(mode);
  const userPrompt = buildConstrainedUserPrompt(trimmedQuery, validPassages, mode);

  // Deterministic edge-case gatekeeper: Empty passage list never touches the LLM.
  if (validPassages.length === 0) {
    const answer =
      "I don't know based on the provided passages. No source passages were supplied to verify or answer this query.";
    return {
      verdict: 'INSUFFICIENT',
      answer,
      citedPassageIds: [],
      claims: [],
      missingInformation: [
        'No retrieved source passages were provided for this query.',
      ],
      abstentionReason:
        'Deterministic gatekeeper short-circuit: retrieved passage list is empty.',
      verification: {
        shortCircuited: true,
        validCitationIds: [],
        invalidCitationIds: [],
        verifiedQuoteCount: 0,
        totalClaimCount: 0,
        explicitAbstentionDetected: true,
        citationIntegrityRate: 1,
      },
      renderedPrompt: {
        systemInstruction,
        userPrompt,
      },
      modelUsed: 'deterministic-gatekeeper',
      latencyMs: Date.now() - start,
    };
  }

  const raw = await callGeminiWithRetry(systemInstruction, userPrompt);

  const passageMap = new Map<string, Passage>(
    validPassages.map((p) => [p.id, p])
  );

  // Enforce binary abstention mode deterministically if model returned PARTIAL
  let finalVerdict: EvidenceVerdict = raw.verdict;
  let finalAnswer = (raw.answer || '').trim();
  let finalClaimsRaw = Array.isArray(raw.claims) ? raw.claims : [];
  let finalMissing = Array.isArray(raw.missingInformation)
    ? raw.missingInformation.filter((m) => typeof m === 'string' && m.trim().length > 0)
    : [];
  let finalAbstentionReason = (raw.abstentionReason || '').trim();

  if (mode === 'binary_abstain' && finalVerdict === 'PARTIAL') {
    finalVerdict = 'INSUFFICIENT';
    const gapText =
      finalMissing.length > 0
        ? ` Missing evidence: ${finalMissing.join('; ')}.`
        : '';
    finalAnswer = `I don't know based on the provided passages. In strict binary abstention mode, partial evidence is insufficient to issue a complete answer.${gapText}`;
    finalClaimsRaw = [];
    finalAbstentionReason =
      finalAbstentionReason ||
      'Binary abstention mode requires complete coverage of all query parts.';
  }

  if (finalVerdict === 'INSUFFICIENT') {
    finalClaimsRaw = [];
    if (!detectsExplicitAbstention(finalAnswer)) {
      finalAnswer = `I don't know based on the provided passages. ${finalAnswer}`.trim();
    }
  }

  // Post-generation citation & verbatim quote verification
  const claimedIds = new Set<string>([
    ...(Array.isArray(raw.citedPassageIds) ? raw.citedPassageIds : []),
    ...extractInlineCitationIds(finalAnswer),
    ...finalClaimsRaw.map((c) => c.passageId),
  ]);

  const validCitationIds: string[] = [];
  const invalidCitationIds: string[] = [];

  for (const id of claimedIds) {
    if (passageMap.has(id)) {
      validCitationIds.push(id);
    } else if (id.trim().length > 0) {
      invalidCitationIds.push(id);
    }
  }

  const verifiedClaims: GroundedClaim[] = finalClaimsRaw.map((claim) => {
    const passage = passageMap.get(claim.passageId);
    const passageExists = Boolean(passage);
    const quoteVerified = passage
      ? verifyQuoteInPassage(claim.quote || '', passage.text)
      : false;
    return {
      statement: claim.statement,
      passageId: claim.passageId,
      quote: claim.quote,
      passageExists,
      quoteVerified,
    };
  });

  const verifiedQuoteCount = verifiedClaims.filter((c) => c.quoteVerified).length;
  const totalCitations = validCitationIds.length + invalidCitationIds.length;
  const citationIntegrityRate =
    totalCitations === 0 ? 1 : validCitationIds.length / totalCitations;

  return {
    verdict: finalVerdict,
    answer: finalAnswer,
    citedPassageIds: finalVerdict === 'INSUFFICIENT' ? [] : validCitationIds,
    claims: verifiedClaims,
    missingInformation: finalMissing,
    abstentionReason: finalAbstentionReason,
    verification: {
      shortCircuited: false,
      validCitationIds,
      invalidCitationIds,
      verifiedQuoteCount,
      totalClaimCount: verifiedClaims.length,
      explicitAbstentionDetected: detectsExplicitAbstention(finalAnswer),
      citationIntegrityRate,
    },
    renderedPrompt: {
      systemInstruction,
      userPrompt,
    },
    modelUsed: MODEL_NAME,
    latencyMs: Date.now() - start,
  };
}
