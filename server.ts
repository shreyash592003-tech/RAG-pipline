import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { RAG_TEST_CASES } from './src/rag/testSuite';
import type {
  ConstraintMode,
  EvaluatedTestCase,
  EvaluationSummary,
  Passage,
} from './src/rag/types';
import { generateConstrainedAnswer } from './src/server/ragGenerator';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function formatApiError(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; message?: string };
  let status = typeof anyErr?.status === 'number' ? anyErr.status : 500;
  let rawMessage = anyErr?.message || 'Unexpected server error while generating answer.';

  // Unwrap nested JSON error payloads returned by SDK
  if (rawMessage.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error?.message) {
        rawMessage = parsed.error.message;
      }
      if (typeof parsed?.error?.code === 'number') {
        status = parsed.error.code;
      }
    } catch {
      // Keep original message if not JSON
    }
  }

  if (status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'Gemini API authentication failed. Please verify your API key in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached. Wait a moment and retry, or check your key tier in Settings > Secrets.',
    };
  }
  if (status === 503 || rawMessage.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message:
        'The Gemini model is temporarily experiencing high demand. Please retry in a few seconds.',
    };
  }
  return { status, message: rawMessage };
}

function evaluateCaseResult(
  expectedVerdict: 'SUPPORTED' | 'PARTIAL' | 'INSUFFICIENT',
  result: Awaited<ReturnType<typeof generateConstrainedAnswer>>,
  testCaseId: string
): EvaluatedTestCase {
  const verdictMatched = result.verdict === expectedVerdict;
  const abstentionCorrect =
    expectedVerdict === 'INSUFFICIENT'
      ? result.verdict === 'INSUFFICIENT' && result.verification.explicitAbstentionDetected
      : result.verdict !== 'INSUFFICIENT';
  const citationIntegrityPassed = result.verification.invalidCitationIds.length === 0;

  return {
    testCaseId,
    expectedVerdict,
    actualVerdict: result.verdict,
    verdictMatched,
    abstentionCorrect,
    citationIntegrityPassed,
    result,
  };
}

function computeEvaluationSummary(evaluations: EvaluatedTestCase[]): EvaluationSummary {
  const totalCases = evaluations.length;
  const verdictMatches = evaluations.filter((e) => e.verdictMatched).length;
  const verdictAccuracy = totalCases === 0 ? 0 : verdictMatches / totalCases;

  const expectedInsufficient = evaluations.filter(
    (e) => e.expectedVerdict === 'INSUFFICIENT'
  );
  const predictedInsufficient = evaluations.filter(
    (e) => e.actualVerdict === 'INSUFFICIENT'
  );
  const trueAbstentions = evaluations.filter(
    (e) => e.expectedVerdict === 'INSUFFICIENT' && e.actualVerdict === 'INSUFFICIENT'
  );

  const abstentionRecall =
    expectedInsufficient.length === 0
      ? null
      : trueAbstentions.length / expectedInsufficient.length;
  const abstentionPrecision =
    predictedInsufficient.length === 0
      ? null
      : trueAbstentions.length / predictedInsufficient.length;

  const integritySum = evaluations.reduce(
    (sum, e) => sum + e.result.verification.citationIntegrityRate,
    0
  );
  const citationIntegrityRate = totalCases === 0 ? 1 : integritySum / totalCases;

  const latencySum = evaluations.reduce((sum, e) => sum + e.result.latencyMs, 0);
  const averageLatencyMs = totalCases === 0 ? 0 : Math.round(latencySum / totalCases);

  return {
    totalCases,
    verdictMatches,
    verdictAccuracy,
    abstentionPrecision,
    abstentionRecall,
    citationIntegrityRate,
    averageLatencyMs,
    evaluations,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/rag/test-cases', (_req, res) => {
    res.json({ testCases: RAG_TEST_CASES });
  });

  app.post('/api/rag/generate', async (req, res) => {
    try {
      const { query, passages, mode } = req.body as {
        query?: unknown;
        passages?: unknown;
        mode?: unknown;
      };

      if (typeof query !== 'string' || query.trim().length === 0) {
        res.status(400).json({ error: 'A non-empty query string is required.' });
        return;
      }

      if (!Array.isArray(passages)) {
        res.status(400).json({ error: 'passages must be an array.' });
        return;
      }

      const sanitizedPassages: Passage[] = passages.map((item, idx) => {
        const record = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          id: typeof record.id === 'string' && record.id.trim() ? record.id.trim() : `P${idx + 1}`,
          source: typeof record.source === 'string' ? record.source : `Passage ${idx + 1}`,
          text: typeof record.text === 'string' ? record.text : '',
        };
      });

      const constraintMode: ConstraintMode =
        mode === 'binary_abstain' ? 'binary_abstain' : 'allow_partial';

      const result = await generateConstrainedAnswer({
        query,
        passages: sanitizedPassages,
        mode: constraintMode,
      });

      res.json(result);
    } catch (err: unknown) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/rag/evaluate', async (req, res) => {
    try {
      const { testCaseIds, mode } = (req.body || {}) as {
        testCaseIds?: unknown;
        mode?: unknown;
      };

      const constraintMode: ConstraintMode =
        mode === 'binary_abstain' ? 'binary_abstain' : 'allow_partial';

      const selectedCases =
        Array.isArray(testCaseIds) && testCaseIds.length > 0
          ? RAG_TEST_CASES.filter((tc) => testCaseIds.includes(tc.id))
          : RAG_TEST_CASES;

      if (selectedCases.length === 0) {
        res.status(400).json({ error: 'No matching test cases found.' });
        return;
      }

      // Run evaluations with bounded concurrency (2 at a time) to avoid bursting rate limits
      const evaluations: EvaluatedTestCase[] = [];
      for (const tc of selectedCases) {
        const result = await generateConstrainedAnswer({
          query: tc.query,
          passages: tc.passages,
          mode: constraintMode,
        });
        const expectedForMode =
          constraintMode === 'binary_abstain' && tc.expectedVerdict === 'PARTIAL'
            ? 'INSUFFICIENT'
            : tc.expectedVerdict;
        evaluations.push(evaluateCaseResult(expectedForMode, result, tc.id));
      }

      const summary = computeEvaluationSummary(evaluations);
      res.json(summary);
    } catch (err: unknown) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Verity RAG server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
